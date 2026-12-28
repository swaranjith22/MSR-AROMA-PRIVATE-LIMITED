import 'reflect-metadata'
import { randomUUID } from 'node:crypto'
import { NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { ValidationPipe } from '@nestjs/common'
import { json, NextFunction, Request, Response, urlencoded } from 'express'
import cookieParser = require('cookie-parser')
import helmet from 'helmet'
import { AppModule } from './app.module'
import { AuthenticatedRequest } from './common/decorators/access.decorator'
import { HttpExceptionFilter } from './common/filters/http-exception.filter'
import { allowedOrigins, isLocalDevelopmentDatabase, requireSecret } from './common/utils/config'

async function start() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL must be configured.')
  // The restricted application role is a local-development convenience. Do
  // not rewrite DATABASE_URL for test, staging, or production deployments.
  if (isLocalDevelopmentDatabase() && process.env.APP_DB_PASSWORD) {
    process.env.DATABASE_URL =
      `postgresql://msr_app:${process.env.APP_DB_PASSWORD}@127.0.0.1:55432/msr_dev`
  }
  requireSecret('JWT_SECRET')
  requireSecret('MFA_ENCRYPTION_KEY')
  const origins = allowedOrigins()
  const app = await NestFactory.create(AppModule, { bodyParser: false })
  app.setGlobalPrefix('api/v1')
  app.enableShutdownHooks()
  app.getHttpAdapter().getInstance().disable('x-powered-by')
  app.use(helmet())
  app.use(json({ limit: '1mb' }))
  app.use(urlencoded({ extended: false, limit: '1mb' }))
  app.use(cookieParser())
  app.use((request: Request & AuthenticatedRequest, response: Response, next: NextFunction) => {
    request.requestId = randomUUID()
    response.setHeader('X-Request-Id', request.requestId)
    next()
  })
  app.enableCors({
    origin: (origin: string | undefined, callback: (error: Error | null, allowed?: boolean) => void) => {
      if (!origin || origins.includes(origin)) callback(null, true)
      // Do not emit CORS headers for unknown origins. Cookie-authenticated
      // endpoints additionally reject them in AuthController, avoiding a
      // browser-accessible error response while retaining a clear 401.
      else callback(null, false)
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'X-CSRF-Protection', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
  })
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    forbidUnknownValues: true,
  }))
  app.useGlobalFilters(new HttpExceptionFilter())

  if (process.env.NODE_ENV !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('MSR Aroma ERP API')
      .setDescription('Authentication and access-control API. Bearer access tokens expire after 15 minutes; refresh cookies are HttpOnly and rotated.')
      .setVersion('1.0')
      .addBearerAuth()
      .addCookieAuth('msr_refresh', { type: 'apiKey', in: 'cookie', name: 'msr_refresh' }, 'refresh')
      .build()
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swaggerConfig))
  }

  const port = Number(process.env.PORT ?? 4000)
  if (port !== 4000 && process.env.INTEGRATION_TEST_MODE !== 'true') {
    throw new Error('The API port is fixed at 4000 outside isolated integration tests.')
  }
  await app.listen(port, '127.0.0.1')
}

void start()
