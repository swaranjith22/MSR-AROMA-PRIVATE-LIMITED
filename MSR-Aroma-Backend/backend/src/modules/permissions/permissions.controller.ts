import { Controller, Get } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { ApiTags } from '@nestjs/swagger'
import { RequirePermission } from '../../common/decorators/access.decorator'
import { UsersService } from '../users/users.service'

@ApiTags('Permissions')
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly users: UsersService) {}

  @RequirePermission('permissions', PermissionAction.VIEW)
  @Get()
  list() {
    return this.users.permissions()
  }
}
