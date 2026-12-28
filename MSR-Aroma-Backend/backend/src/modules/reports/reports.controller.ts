import { Controller, Get, Param, Query } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { ApiTags } from '@nestjs/swagger'
import { AuthenticatedUser, CurrentUser, RequirePermission } from '../../common/decorators/access.decorator'
import { ReportQueryDto } from './reports.dto'
import { ReportsService } from './reports.service'

@ApiTags('Reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @RequirePermission('reports', PermissionAction.VIEW)
  @Get(':type')
  generate(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('type') type: string,
    @Query() query: ReportQueryDto,
  ) {
    return this.reports.generate(actor, type, query)
  }
}
