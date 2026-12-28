import { PaymentMethod } from '@prisma/client'
import { Type } from 'class-transformer'
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator'

const QUANTITY_PATTERN = /^\d+(?:\.\d{1,3})?$/
const INTEGER_STRING_PATTERN = /^[1-9]\d{0,17}$/

export class CreateWarehouseDto {
  @IsString() @Matches(/^[A-Za-z0-9_-]{2,32}$/) code!: string
  @IsString() @MinLength(2) @MaxLength(120) name!: string
}

export class UpdateCompanySettingsDto {
  @IsInt() @Min(0) @Max(10000) defaultGstRateBasisPoints!: number
  @IsInt() @Min(0) @Max(10000) maxDiscountBasisPoints!: number
  @IsOptional() @IsUUID() defaultWarehouseId?: string | null
}

export class OpeningStockDto {
  @IsUUID() skuId!: string
  @IsUUID() warehouseId!: string
  @IsString() @Matches(QUANTITY_PATTERN) quantity!: string
  @IsOptional() @IsString() @MaxLength(80) batchNo?: string
  @IsOptional() @IsDateString() expiryDate?: string
  @IsUUID() idempotencyKey!: string
}

export class InvoiceItemDto {
  @IsUUID() skuId!: string
  @IsString() @Matches(QUANTITY_PATTERN) quantity!: string
  @IsOptional() @IsInt() @Min(0) @Max(10000) discountBasisPoints = 0
}

export class CreateInvoiceDto {
  @IsUUID() dealerId!: string
  @IsOptional() @IsUUID() warehouseId?: string
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => InvoiceItemDto)
  items!: InvoiceItemDto[]
  @IsUUID() idempotencyKey!: string
}

export class CreatePaymentDto {
  @IsUUID() dealerId!: string
  @IsEnum(PaymentMethod) method!: PaymentMethod
  @IsString() @Matches(INTEGER_STRING_PATTERN) amountPaise!: string
  @IsDateString() collectedAt!: string
  @IsOptional() @IsString() @MaxLength(120) reference?: string
  @IsUUID() idempotencyKey!: string
}

export class RejectPaymentDto {
  @IsString() @MinLength(2) @MaxLength(500) reason!: string
}

export class SalesReturnItemDto {
  @IsUUID() skuId!: string
  @IsString() @Matches(QUANTITY_PATTERN) quantity!: string
  @IsOptional() @IsBoolean() restock = true
  @IsOptional() @IsString() @MaxLength(80) batchNo?: string
  @IsOptional() @IsDateString() expiryDate?: string
}

export class CreateSalesReturnDto {
  @IsUUID() invoiceId!: string
  @IsString() @MinLength(2) @MaxLength(500) reason!: string
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => SalesReturnItemDto)
  items!: SalesReturnItemDto[]
  @IsUUID() idempotencyKey!: string
}

export class PaginationDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1000) page = 1
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 25
}
