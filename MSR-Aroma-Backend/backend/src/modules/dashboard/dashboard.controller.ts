import { Controller, Get, Query } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { ApiTags } from '@nestjs/swagger'
import { AuthenticatedUser, CurrentUser, RequirePermission } from '../../common/decorators/access.decorator'
import { DashboardQueryDto } from './dashboard.dto'
import { DashboardService } from './dashboard.service'

@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @RequirePermission('dashboard', PermissionAction.VIEW)
  @Get('summary')
  summary(@CurrentUser() actor: AuthenticatedUser, @Query() query: DashboardQueryDto) {
    return this.dashboard.summary(actor, query)
  }
}
