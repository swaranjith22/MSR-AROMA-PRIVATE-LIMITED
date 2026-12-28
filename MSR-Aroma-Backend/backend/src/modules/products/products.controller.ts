import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { Request } from 'express'
import { AuthenticatedUser, CurrentUser, RequirePermission } from '../../common/decorators/access.decorator'
import { CreateProductDto, ProductStatusDto, UpdateProductDto } from './products.dto'
import { ProductsService } from './products.service'

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get() @RequirePermission('products', PermissionAction.VIEW)
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: Record<string, unknown>) { return this.products.list(actor, query) }
  @Get(':id') @RequirePermission('products', PermissionAction.VIEW)
  get(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) { return this.products.get(actor, id) }
  @Get(':id/history') @RequirePermission('products', PermissionAction.VIEW)
  history(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) { return this.products.history(actor, id) }
  @Post() @RequirePermission('products', PermissionAction.CREATE)
  create(@CurrentUser() actor: AuthenticatedUser, @Body() input: CreateProductDto, @Req() request: Request) { return this.products.create(actor, input, request) }
  @Patch(':id') @RequirePermission('products', PermissionAction.UPDATE)
  update(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Body() input: UpdateProductDto, @Req() request: Request) { return this.products.update(actor, id, input, request) }
  @Patch(':id/status') @RequirePermission('products', PermissionAction.UPDATE)
  status(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Body() input: ProductStatusDto, @Req() request: Request) { return this.products.update(actor, id, input, request) }
}
