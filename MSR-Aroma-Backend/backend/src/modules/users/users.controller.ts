import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { ApiTags } from '@nestjs/swagger'
import { Request } from 'express'
import { AuthenticatedUser, CurrentUser, RequirePermission } from '../../common/decorators/access.decorator'
import {
  CreateUserDto,
  UpdatePermissionsDto,
  UpdateRoleDto,
  UpdateUserDto,
} from './users.dto'
import { UsersService } from './users.service'

@ApiTags('Users')
@Controller()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @RequirePermission('users', PermissionAction.VIEW)
  @Get('users')
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: Record<string, unknown>) {
    return this.users.list(actor, query)
  }

  @RequirePermission('users', PermissionAction.VIEW)
  @Get('users/:id')
  get(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) {
    return this.users.get(actor, id)
  }

  @RequirePermission('users', PermissionAction.CREATE)
  @Post('users')
  create(@CurrentUser() actor: AuthenticatedUser, @Body() body: CreateUserDto, @Req() request: Request) {
    return this.users.create(actor, body, request)
  }

  @RequirePermission('users', PermissionAction.UPDATE)
  @Patch('users/:id')
  update(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Body() body: UpdateUserDto, @Req() request: Request) {
    return this.users.update(actor, id, body, request)
  }

  @RequirePermission('users', PermissionAction.UPDATE)
  @Patch('users/:id/activate')
  activate(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Req() request: Request) {
    return this.users.activate(actor, id, request)
  }

  @RequirePermission('users', PermissionAction.UPDATE)
  @Patch('users/:id/deactivate')
  deactivate(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Req() request: Request) {
    return this.users.deactivate(actor, id, request)
  }

  @RequirePermission('users', PermissionAction.MANAGE)
  @Patch('users/:id/role')
  changeRole(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Body() body: UpdateRoleDto, @Req() request: Request) {
    return this.users.changeRole(actor, id, body, request)
  }

  @RequirePermission('users', PermissionAction.MANAGE)
  @Patch('users/:id/permissions')
  changePermissions(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Body() body: UpdatePermissionsDto, @Req() request: Request) {
    return this.users.changeOverrides(actor, id, body, request)
  }

  @RequirePermission('users', PermissionAction.MANAGE)
  @Post('users/:id/reset-password')
  resetPassword(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Req() request: Request) {
    return this.users.resetPassword(actor, id, request)
  }

  @RequirePermission('users', PermissionAction.MANAGE)
  @Post('users/:id/revoke-sessions')
  revokeSessions(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Req() request: Request) {
    return this.users.revokeSessions(actor, id, request)
  }

}
