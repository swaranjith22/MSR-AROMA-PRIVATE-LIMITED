import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common'
import { Response } from 'express'
import { AuthenticatedRequest } from '../decorators/access.decorator'

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp()
    const request = context.getRequest<AuthenticatedRequest>()
    const response = context.getResponse<Response>()
    const status = exception instanceof HttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR
    const message = exception instanceof HttpException
      ? exception.getResponse()
      : 'An unexpected server error occurred.'
    if (!(exception instanceof HttpException)) {
      console.error('Unhandled request error', {
        requestId: request.requestId,
        name: exception instanceof Error ? exception.name : 'UnknownError',
      })
    }
    response.status(status).json({
      statusCode: status,
      message,
      requestId: request.requestId,
    })
  }
}
