import { Module } from '@nestjs/common'
import { ProductsController } from './products.controller'
import { ProductsService } from './products.service'
import { CatalogService } from './catalog.service'
import { CatalogController } from './catalog.controller'

@Module({ controllers: [ProductsController, CatalogController], providers: [ProductsService, CatalogService] })
export class ProductsModule {}
