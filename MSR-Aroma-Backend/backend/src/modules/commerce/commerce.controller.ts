import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { Request } from 'express'
import { ApiTags } from '@nestjs/swagger'
import { AuthenticatedUser, CurrentUser, RequirePermission } from '../../common/decorators/access.decorator'
import {
  CreateInvoiceDto,
  CreatePaymentDto,
  CreateSalesReturnDto,
  CreateWarehouseDto,
  OpeningStockDto,
  PaginationDto,
  RejectPaymentDto,
  UpdateCompanySettingsDto,
} from './commerce.dto'
import { CommerceService } from './commerce.service'

@ApiTags('Commerce')
@Controller()
export class CommerceController {
  constructor(private readonly commerce: CommerceService) {}

  @RequirePermission('settings', PermissionAction.VIEW)
  @Get('company-settings')
  settings(@CurrentUser() actor: AuthenticatedUser) {
    return this.commerce.settings(actor)
  }

  @RequirePermission('settings', PermissionAction.MANAGE)
  @Patch('company-settings')
  updateSettings(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() input: UpdateCompanySettingsDto,
    @Req() request: Request,
  ) {
    return this.commerce.updateSettings(actor, input, request)
  }

  @RequirePermission('inventory', PermissionAction.VIEW)
  @Get('warehouses')
  warehouses(@CurrentUser() actor: AuthenticatedUser) {
    return this.commerce.warehouses(actor)
  }

  @RequirePermission('inventory', PermissionAction.CREATE)
  @Post('warehouses')
  createWarehouse(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() input: CreateWarehouseDto,
    @Req() request: Request,
  ) {
    return this.commerce.createWarehouse(actor, input, request)
  }

  @RequirePermission('inventory', PermissionAction.VIEW)
  @Get('stock')
  stock(@CurrentUser() actor: AuthenticatedUser) {
    return this.commerce.stock(actor)
  }

  @RequirePermission('inventory', PermissionAction.VIEW)
  @Get('stock/movements')
  stockMovements(@CurrentUser() actor: AuthenticatedUser, @Query() query: PaginationDto) {
    return this.commerce.stockMovements(actor, query)
  }

  @RequirePermission('inventory', PermissionAction.CREATE)
  @Post('stock/opening')
  openingStock(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() input: OpeningStockDto,
    @Req() request: Request,
  ) {
    return this.commerce.openingStock(actor, input, request)
  }

  @RequirePermission('invoices', PermissionAction.VIEW)
  @Get('invoices')
  invoices(@CurrentUser() actor: AuthenticatedUser, @Query() query: PaginationDto) {
    return this.commerce.invoices(actor, query)
  }

  @RequirePermission('invoices', PermissionAction.VIEW)
  @Get('invoices/:id')
  invoice(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) {
    return this.commerce.invoice(actor, id)
  }

  @RequirePermission('invoices', PermissionAction.CREATE)
  @Post('invoices')
  createInvoice(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() input: CreateInvoiceDto,
    @Req() request: Request,
  ) {
    return this.commerce.createInvoice(actor, input, request)
  }

  @RequirePermission('invoices', PermissionAction.APPROVE)
  @Post('invoices/:id/discount/approve')
  approveDiscount(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.commerce.approveDiscount(actor, id, request)
  }

  @RequirePermission('invoices', PermissionAction.APPROVE)
  @Post('invoices/:id/approve')
  approveInvoice(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.commerce.approveInvoice(actor, id, request)
  }

  @RequirePermission('payments', PermissionAction.VIEW)
  @Get('payments')
  payments(@CurrentUser() actor: AuthenticatedUser, @Query() query: PaginationDto) {
    return this.commerce.payments(actor, query)
  }

  @RequirePermission('payments', PermissionAction.CREATE)
  @Post('payments')
  createPayment(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() input: CreatePaymentDto,
    @Req() request: Request,
  ) {
    return this.commerce.createPayment(actor, input, request)
  }

  @RequirePermission('payments', PermissionAction.APPROVE)
  @Post('payments/:id/approve')
  approvePayment(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.commerce.approvePayment(actor, id, request)
  }

  @RequirePermission('payments', PermissionAction.REJECT)
  @Post('payments/:id/reject')
  rejectPayment(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: RejectPaymentDto,
    @Req() request: Request,
  ) {
    return this.commerce.rejectPayment(actor, id, input.reason, request)
  }

  @RequirePermission('payments', PermissionAction.APPROVE)
  @Post('payments/:id/clear')
  clearCheque(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.commerce.clearCheque(actor, id, request)
  }

  @RequirePermission('returns', PermissionAction.VIEW)
  @Get('returns')
  returns(@CurrentUser() actor: AuthenticatedUser, @Query() query: PaginationDto) {
    return this.commerce.returns(actor, query)
  }

  @RequirePermission('returns', PermissionAction.CREATE)
  @Post('returns')
  createReturn(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() input: CreateSalesReturnDto,
    @Req() request: Request,
  ) {
    return this.commerce.createSalesReturn(actor, input, request)
  }

  @RequirePermission('returns', PermissionAction.APPROVE)
  @Post('returns/:id/approve')
  approveReturn(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.commerce.approveReturn(actor, id, request)
  }

  @RequirePermission('ledger', PermissionAction.VIEW)
  @Get('outstanding')
  outstanding(@CurrentUser() actor: AuthenticatedUser) {
    return this.commerce.outstanding(actor)
  }

  @RequirePermission('ledger', PermissionAction.VIEW)
  @Get('parties/:dealerId/ledger')
  ledger(@CurrentUser() actor: AuthenticatedUser, @Param('dealerId') dealerId: string) {
    return this.commerce.ledger(actor, dealerId)
  }
}
