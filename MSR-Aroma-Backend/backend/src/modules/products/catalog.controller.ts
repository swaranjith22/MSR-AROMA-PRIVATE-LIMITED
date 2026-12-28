import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { AuthenticatedUser, CurrentUser, RequirePermission } from '../../common/decorators/access.decorator'
import { CatalogNameDto, ConversionDto, PriceCreateDto, SkuCreateDto, SkuUpdateDto, TaxCreateDto, UnitCreateDto } from './catalog.dto'
import { CatalogService } from './catalog.service'

@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}
  @Get('products/:id/skus') @RequirePermission('skus', PermissionAction.VIEW)
  productSkus(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) { return this.catalog.listSkus(actor, id) }
  @Post('products/:id/skus') @RequirePermission('skus', PermissionAction.CREATE)
  createSku(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Body() body: SkuCreateDto) { return this.catalog.createSku(actor, id, body) }
  @Get('skus') @RequirePermission('skus', PermissionAction.VIEW)
  skus(@CurrentUser() actor: AuthenticatedUser) { return this.catalog.listSkus(actor) }
  @Patch('skus/:id') @RequirePermission('skus', PermissionAction.UPDATE)
  updateSku(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string, @Body() body: SkuUpdateDto) { return this.catalog.updateSku(actor, id, body) }
  @Get('categories') @RequirePermission('categories', PermissionAction.VIEW)
  categories(@CurrentUser() actor: AuthenticatedUser) { return this.catalog.names(actor, 'categories') }
  @Post('categories') @RequirePermission('categories', PermissionAction.CREATE)
  createCategory(@CurrentUser() actor: AuthenticatedUser, @Body() body: CatalogNameDto) { return this.catalog.createName(actor, 'categories', body) }
  @Get('brands') @RequirePermission('brands', PermissionAction.VIEW)
  brands(@CurrentUser() actor: AuthenticatedUser) { return this.catalog.names(actor, 'brands') }
  @Post('brands') @RequirePermission('brands', PermissionAction.CREATE)
  createBrand(@CurrentUser() actor: AuthenticatedUser, @Body() body: CatalogNameDto) { return this.catalog.createName(actor, 'brands', body) }
  @Get('units') @RequirePermission('units', PermissionAction.VIEW)
  units(@CurrentUser() actor: AuthenticatedUser) { return this.catalog.names(actor, 'units') }
  @Post('units') @RequirePermission('units', PermissionAction.CREATE)
  createUnit(@CurrentUser() actor: AuthenticatedUser, @Body() body: UnitCreateDto) { return this.catalog.createName(actor, 'units', body) }
  @Get('packaging-types') @RequirePermission('units', PermissionAction.VIEW)
  packaging(@CurrentUser() actor: AuthenticatedUser) { return this.catalog.names(actor, 'packaging') }
  @Post('packaging-types') @RequirePermission('units', PermissionAction.CREATE)
  createPackaging(@CurrentUser() actor: AuthenticatedUser, @Body() body: CatalogNameDto) { return this.catalog.createName(actor, 'packaging', body) }
  @Post('price-lists/items') @RequirePermission('pricing', PermissionAction.CREATE)
  createPrice(@CurrentUser() actor: AuthenticatedUser, @Body() body: PriceCreateDto) { return this.catalog.createPrice(actor, body) }
  @Get('price-lists/history') @RequirePermission('pricing', PermissionAction.VIEW)
  priceHistory(@CurrentUser() actor: AuthenticatedUser, @Query('skuId') skuId?: string, @Query('productId') productId?: string) {
    return this.catalog.priceHistory(actor, { skuId, productId })
  }
  @Get('pricing/resolve') @RequirePermission('pricing', PermissionAction.VIEW)
  resolve(@CurrentUser() actor: AuthenticatedUser, @Query() query: Record<string, string>) { return this.catalog.resolve(actor, query) }
  @Get('unit-conversions') @RequirePermission('units', PermissionAction.VIEW)
  conversions(@CurrentUser() actor: AuthenticatedUser) { return this.catalog.conversions(actor) }
  @Post('unit-conversions') @RequirePermission('units', PermissionAction.CREATE)
  createConversion(@CurrentUser() actor: AuthenticatedUser, @Body() body: ConversionDto) { return this.catalog.createConversion(actor, body) }
  @Get('tax-configurations') @RequirePermission('tax_configurations', PermissionAction.VIEW)
  taxes(@CurrentUser() actor: AuthenticatedUser) { return this.catalog.taxes(actor) }
  @Post('tax-configurations') @RequirePermission('tax_configurations', PermissionAction.CREATE)
  createTax(@CurrentUser() actor: AuthenticatedUser, @Body() body: TaxCreateDto) { return this.catalog.createTax(actor, body) }
  @Patch('tax-configurations/:id/verify') @RequirePermission('tax_configurations', PermissionAction.APPROVE)
  verifyTax(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) { return this.catalog.verifyTax(actor, id) }
}
