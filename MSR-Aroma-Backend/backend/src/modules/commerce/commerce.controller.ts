import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { Request } from 'express'
import { ApiTags } from '@nestjs/swagger'
import { AuthenticatedOnly, AuthenticatedUser, CurrentUser, RequirePermission } from '../../common/decorators/access.decorator'
import {
  ConvertSalesOrderDto,
  CreateInvoiceDto,
  CreatePaymentDto,
  CreateSalesOrderDto,
  CreateSalesReturnDto,
  CreateWarehouseDto,
  InvoiceQueryDto,
  OpeningStockDto,
  PaginationDto,
  PaymentQueryDto,
  RejectPaymentDto,
  ReturnQueryDto,
  ReverseTransactionDto,
  SalesOrderQueryDto,
  StockAdjustmentDto,
  StockInwardDto,
  StockStatusTransferDto,
  UpdateApprovalPolicyDto,
  UpdateCompanySettingsDto,
  UpdateWarehouseDto,
  WarehouseTransferDto,
} from './commerce.dto'
import { CommerceService } from './commerce.service'
import { CommerceExtendedService } from './commerce-extended.service'

@ApiTags('Commerce')
@Controller()
export class CommerceController {
  constructor(
    private readonly commerce: CommerceService,
    private readonly extended: CommerceExtendedService,
  ) {}

  @RequirePermission('settings', PermissionAction.VIEW)
  @Get('company-settings')
  settings(@CurrentUser() actor: AuthenticatedUser) {
    return this.commerce.settings(actor)
  }

  @AuthenticatedOnly()
  @Get('company-settings/profile')
  publicProfile(@CurrentUser() actor: AuthenticatedUser) {
    return this.commerce.publicProfile(actor)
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

  @RequirePermission('settings', PermissionAction.VIEW)
  @Get('approval-policies')
  approvalPolicies(@CurrentUser() actor: AuthenticatedUser) {
    return this.commerce.approvalPolicies(actor)
  }

  @RequirePermission('settings', PermissionAction.MANAGE)
  @Patch('approval-policies/:category')
  updateApprovalPolicy(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('category') category: string,
    @Body() input: UpdateApprovalPolicyDto,
    @Req() request: Request,
  ) {
    return this.commerce.updateApprovalPolicy(actor, category, input, request)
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

  @RequirePermission('inventory', PermissionAction.UPDATE)
  @Patch('warehouses/:id')
  updateWarehouse(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: UpdateWarehouseDto,
    @Req() request: Request,
  ) {
    return this.extended.updateWarehouse(actor, id, input, request)
  }

  @RequirePermission('inventory', PermissionAction.VIEW)
  @Get('stock')
  stock(@CurrentUser() actor: AuthenticatedUser) {
    return this.commerce.stock(actor)
  }

  @RequirePermission('inventory', PermissionAction.VIEW)
  @Get('stock/alerts')
  stockAlerts(@CurrentUser() actor: AuthenticatedUser) {
    return this.extended.stockAlerts(actor)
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

  @RequirePermission('inventory', PermissionAction.CREATE)
  @Post('stock/inward')
  stockInward(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() input: StockInwardDto,
    @Req() request: Request,
  ) {
    return this.extended.stockInward(actor, input, request)
  }

  @RequirePermission('inventory', PermissionAction.UPDATE)
  @Post('stock/adjust')
  adjustStock(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() input: StockAdjustmentDto,
    @Req() request: Request,
  ) {
    return this.extended.adjustStock(actor, input, request)
  }

  @RequirePermission('inventory', PermissionAction.UPDATE)
  @Post('stock/status')
  transferStockStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() input: StockStatusTransferDto,
    @Req() request: Request,
  ) {
    return this.extended.transferStockStatus(actor, input, request)
  }

  @RequirePermission('inventory', PermissionAction.UPDATE)
  @Post('stock/transfer')
  transferWarehouse(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() input: WarehouseTransferDto,
    @Req() request: Request,
  ) {
    return this.extended.transferWarehouse(actor, input, request)
  }

  @RequirePermission('orders', PermissionAction.VIEW)
  @Get('sales-orders')
  salesOrders(@CurrentUser() actor: AuthenticatedUser, @Query() query: SalesOrderQueryDto) {
    return this.extended.listSalesOrders(actor, query)
  }

  @RequirePermission('orders', PermissionAction.VIEW)
  @Get('sales-orders/:id')
  salesOrder(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) {
    return this.extended.getSalesOrder(actor, id)
  }

  @RequirePermission('orders', PermissionAction.CREATE)
  @Post('sales-orders')
  createSalesOrder(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() input: CreateSalesOrderDto,
    @Req() request: Request,
  ) {
    return this.extended.createSalesOrder(actor, input, request)
  }

  @RequirePermission('orders', PermissionAction.APPROVE)
  @Post('sales-orders/:id/approve')
  approveSalesOrder(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.extended.approveSalesOrder(actor, id, request)
  }

  @RequirePermission('orders', PermissionAction.CANCEL)
  @Post('sales-orders/:id/cancel')
  cancelSalesOrder(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.extended.cancelSalesOrder(actor, id, request)
  }

  @RequirePermission('invoices', PermissionAction.CREATE)
  @Post('sales-orders/:id/convert')
  convertSalesOrder(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: ConvertSalesOrderDto,
    @Req() request: Request,
  ) {
    return this.extended.convertSalesOrder(actor, id, input, request)
  }

  @RequirePermission('invoices', PermissionAction.VIEW)
  @Get('invoices')
  invoices(@CurrentUser() actor: AuthenticatedUser, @Query() query: InvoiceQueryDto) {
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

  @RequirePermission('invoices', PermissionAction.REJECT)
  @Post('invoices/:id/reject')
  rejectInvoice(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: RejectPaymentDto,
    @Req() request: Request,
  ) {
    return this.extended.rejectInvoice(actor, id, input.reason, request)
  }

  @RequirePermission('invoices', PermissionAction.CANCEL)
  @Post('invoices/:id/reverse')
  reverseInvoice(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: ReverseTransactionDto,
    @Req() request: Request,
  ) {
    return this.extended.reverseInvoice(actor, id, input.reason, request)
  }

  @RequirePermission('payments', PermissionAction.VIEW)
  @Get('payments')
  payments(@CurrentUser() actor: AuthenticatedUser, @Query() query: PaymentQueryDto) {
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

  @RequirePermission('payments', PermissionAction.REJECT)
  @Post('payments/:id/bounce')
  bounceCheque(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: RejectPaymentDto,
    @Req() request: Request,
  ) {
    return this.extended.bounceCheque(actor, id, input.reason, request)
  }

  @RequirePermission('payments', PermissionAction.CANCEL)
  @Post('payments/:id/reverse')
  reversePayment(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: ReverseTransactionDto,
    @Req() request: Request,
  ) {
    return this.extended.reversePayment(actor, id, input.reason, request)
  }

  @RequirePermission('returns', PermissionAction.VIEW)
  @Get('returns')
  returns(@CurrentUser() actor: AuthenticatedUser, @Query() query: ReturnQueryDto) {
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

  @RequirePermission('returns', PermissionAction.REJECT)
  @Post('returns/:id/reject')
  rejectReturn(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: RejectPaymentDto,
    @Req() request: Request,
  ) {
    return this.extended.rejectReturn(actor, id, input.reason, request)
  }

  @RequirePermission('credit_notes', PermissionAction.VIEW)
  @Get('credit-notes')
  creditNotes(@CurrentUser() actor: AuthenticatedUser, @Query() query: PaginationDto) {
    return this.extended.creditNotes(actor, query)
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
