import { Body, Controller, Get, Param, Patch, Req } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { ApiTags } from '@nestjs/swagger'
import { Request } from 'express'
import { AuthenticatedUser, CurrentUser, RequirePermission } from '../../common/decorators/access.decorator'
import { UpdateRolePermissionsDto } from '../users/users.dto'
import { UsersService } from '../users/users.service'

@ApiTags('Roles')
@Controller('roles')
export class RolesController {
  constructor(private readonly users: UsersService) {}

  @RequirePermission('roles', PermissionAction.VIEW)
  @Get()
  list() {
    return this.users.roles()
  }

  @RequirePermission('roles', PermissionAction.VIEW)
  @Get(':id')
  get(@Param('id') id: string) {
    return this.users.role(id)
  }

  @RequirePermission('roles', PermissionAction.VIEW)
  @Get(':id/permissions')
  permissions(@Param('id') id: string) {
    return this.users.rolePermissions(id)
  }

  @RequirePermission('roles', PermissionAction.MANAGE)
  @Patch(':id/permissions')
  updatePermissions(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: UpdateRolePermissionsDto,
    @Req() request: Request,
  ) {
    return this.users.updateRolePermissions(actor, id, body, request)
  }
}
