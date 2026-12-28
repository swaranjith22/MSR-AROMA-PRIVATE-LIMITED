import { Controller, Get, ServiceUnavailableException } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { Public } from '../../common/decorators/access.decorator'
import { PrismaService } from '../../database/prisma.service'

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly db: PrismaService) {}

  @Public()
  @Get()
  async health() {
    try {
      await this.db.$queryRaw`SELECT 1`
      return { status: 'ok' }
    } catch {
      throw new ServiceUnavailableException('Database is unavailable.')
    }
  }
}
