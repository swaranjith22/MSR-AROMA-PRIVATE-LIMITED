import { Controller, Get, Param, Query } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { ApiTags } from '@nestjs/swagger'
import { AuthenticatedUser, CurrentUser, RequirePermission } from '../../common/decorators/access.decorator'
import { AuditService } from './audit.service'

@ApiTags('Audit')
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @RequirePermission('audit_logs', PermissionAction.VIEW)
  @Get()
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: Record<string, unknown>) {
    return this.audit.list(actor, query)
  }

  @RequirePermission('audit_logs', PermissionAction.VIEW)
  @Get(':id')
  get(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) {
    return this.audit.get(actor, id)
  }
}
