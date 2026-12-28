import { Body, Controller, Get, Param, Patch, Post, Put, Query, Req } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { ApiTags } from '@nestjs/swagger'
import { Request } from 'express'
import { AuthenticatedUser, CurrentUser, RequirePermission } from '../../common/decorators/access.decorator'
import {
  AssignEmployeeDealersDto,
  CreateEmployeeDto,
  EmployeeListQueryDto,
  EmployeeSummaryQueryDto,
  UpdateEmployeeDto,
  UpdateEmployeeTargetDto,
} from './employees.dto'
import { EmployeesService } from './employees.service'

@ApiTags('Employees')
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employees: EmployeesService) {}

  @RequirePermission('employees', PermissionAction.VIEW)
  @Get('me/summary')
  mySummary(@CurrentUser() actor: AuthenticatedUser, @Query() query: EmployeeSummaryQueryDto) {
    return this.employees.mySummary(actor, query)
  }

  @RequirePermission('employees', PermissionAction.VIEW)
  @Get()
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: EmployeeListQueryDto) {
    return this.employees.list(actor, query)
  }

  @RequirePermission('employees', PermissionAction.VIEW)
  @Get(':id')
  get(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Query('yearMonth') yearMonth?: string) {
    return this.employees.get(actor, id, yearMonth)
  }

  @RequirePermission('employees', PermissionAction.CREATE)
  @Post()
  create(@CurrentUser() actor: AuthenticatedUser, @Body() body: CreateEmployeeDto, @Req() request: Request) {
    return this.employees.create(actor, body, request)
  }

  @RequirePermission('employees', PermissionAction.UPDATE)
  @Patch(':id')
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: UpdateEmployeeDto,
    @Req() request: Request,
  ) {
    return this.employees.update(actor, id, body, request)
  }

  @RequirePermission('employees', PermissionAction.UPDATE)
  @Patch(':id/target')
  setTarget(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: UpdateEmployeeTargetDto,
    @Req() request: Request,
  ) {
    return this.employees.setTarget(actor, id, body, request)
  }

  @RequirePermission('employees', PermissionAction.UPDATE)
  @Put(':id/dealers')
  assignDealers(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: AssignEmployeeDealersDto,
    @Req() request: Request,
  ) {
    return this.employees.assignDealers(actor, id, body, request)
  }

  @RequirePermission('employees', PermissionAction.MANAGE)
  @Patch(':id/activate')
  activate(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Req() request: Request) {
    return this.employees.setStatus(actor, id, true, request)
  }

  @RequirePermission('employees', PermissionAction.MANAGE)
  @Patch(':id/deactivate')
  deactivate(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Req() request: Request) {
    return this.employees.setStatus(actor, id, false, request)
  }
}
