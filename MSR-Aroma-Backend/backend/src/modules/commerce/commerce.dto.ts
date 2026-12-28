import { InvoiceStatus, PaymentMethod, PaymentStatus, ReturnStatus, SalesOrderStatus } from '@prisma/client'
import { Type } from 'class-transformer'
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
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
  @IsOptional() @IsString() @MaxLength(300) address?: string
  @IsOptional() @IsString() @MaxLength(100) city?: string
  @IsOptional() @IsString() @MaxLength(100) state?: string
}

export class UpdateWarehouseDto {
  @IsInt() @Min(1) version!: number
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?: string
  @IsOptional() @IsBoolean() active?: boolean
  @IsOptional() @IsString() @MaxLength(300) address?: string
  @IsOptional() @IsString() @MaxLength(100) city?: string
  @IsOptional() @IsString() @MaxLength(100) state?: string
}

export class UpdateCompanySettingsDto {
  @IsOptional() @IsInt() @Min(0) @Max(10000) defaultGstRateBasisPoints?: number
  @IsOptional() @IsInt() @Min(0) @Max(10000) maxDiscountBasisPoints?: number
  @IsOptional() @IsUUID() defaultWarehouseId?: string | null
  @IsOptional() @IsString() @MaxLength(160) companyName?: string
  @IsOptional() @IsString() @MaxLength(120) tradeName?: string
  @IsOptional() @IsString() @MaxLength(160) tagline?: string
  @IsOptional() @IsString() @MaxLength(500) logoUrl?: string
  @IsOptional() @IsString() @MaxLength(20) gstin?: string
  @IsOptional() @IsString() @MaxLength(16) pan?: string
  @IsOptional() @IsString() @MaxLength(500) address?: string
  @IsOptional() @IsString() @MaxLength(100) city?: string
  @IsOptional() @IsString() @MaxLength(100) state?: string
  @IsOptional() @IsString() @MaxLength(12) pincode?: string
  @IsOptional() @IsString() @MaxLength(32) phone?: string
  @IsOptional() @IsString() @MaxLength(160) email?: string
  @IsOptional() @IsString() @MaxLength(24) financialYear?: string
  @IsOptional() @IsString() @MaxLength(16) invoicePrefix?: string
  @IsOptional() @IsInt() @Min(1) @Max(100000000) nextInvoiceSequence?: number
  @IsOptional() @IsString() @MaxLength(16) receiptPrefix?: string
  @IsOptional() @IsInt() @Min(1) @Max(100000000) nextReceiptSequence?: number
  @IsOptional() @IsString() @MaxLength(16) creditNotePrefix?: string
  @IsOptional() @IsString() @MaxLength(500) documentFooter?: string
  @IsOptional() @IsString() @MaxLength(120) bankName?: string
  @IsOptional() @IsString() @MaxLength(120) bankAccountName?: string
  @IsOptional() @IsString() @MaxLength(40) bankAccountNumber?: string
  @IsOptional() @IsString() @MaxLength(20) bankIfsc?: string
  @IsOptional() @IsString() @MaxLength(120) bankBranch?: string
  @IsOptional() @IsInt() @Min(0) @Max(365) defaultPaymentTermsDays?: number
}

export class UpdateApprovalPolicyDto {
  @IsInt() @Min(1) version!: number
  @IsOptional() @IsBoolean() required?: boolean
  @IsOptional() @IsString() @Matches(/^\d{1,16}$/) thresholdPaise?: string
  @IsOptional() @IsString() @MaxLength(40) approverRole?: string
  @IsOptional() @IsBoolean() multiStage?: boolean
}

export class OpeningStockDto {
  @IsUUID() skuId!: string
  @IsUUID() warehouseId!: string
  @IsString() @Matches(QUANTITY_PATTERN) quantity!: string
  @IsOptional() @IsString() @MaxLength(80) batchNo?: string
  @IsOptional() @IsDateString() manufacturingDate?: string
  @IsOptional() @IsDateString() expiryDate?: string
  @IsOptional() @IsString() @Matches(QUANTITY_PATTERN) reorderLevel?: string
  @IsUUID() idempotencyKey!: string
}

export class StockInwardDto extends OpeningStockDto {
  @IsOptional() @IsString() @MaxLength(300) note?: string
}

export class StockAdjustmentDto {
  @IsUUID() skuId!: string
  @IsUUID() warehouseId!: string
  @IsIn(['INCREASE', 'DECREASE']) deltaType!: 'INCREASE' | 'DECREASE'
  @IsString() @Matches(QUANTITY_PATTERN) quantity!: string
  @IsOptional() @IsString() @MaxLength(80) batchNo?: string
  @IsString() @MinLength(2) @MaxLength(300) reason!: string
  @IsUUID() idempotencyKey!: string
}

export class StockStatusTransferDto {
  @IsUUID() skuId!: string
  @IsUUID() warehouseId!: string
  @IsOptional() @IsString() @MaxLength(80) batchNo?: string
  @IsIn(['AVAILABLE', 'QUARANTINED']) sourceBucket!: 'AVAILABLE' | 'QUARANTINED'
  @IsIn(['AVAILABLE', 'QUARANTINED', 'DAMAGED', 'EXPIRED']) targetBucket!: 'AVAILABLE' | 'QUARANTINED' | 'DAMAGED' | 'EXPIRED'
  @IsString() @Matches(QUANTITY_PATTERN) quantity!: string
  @IsString() @MinLength(2) @MaxLength(300) reason!: string
  @IsUUID() idempotencyKey!: string
}

export class WarehouseTransferDto {
  @IsUUID() skuId!: string
  @IsUUID() fromWarehouseId!: string
  @IsUUID() toWarehouseId!: string
  @IsOptional() @IsString() @MaxLength(80) batchNo?: string
  @IsString() @Matches(QUANTITY_PATTERN) quantity!: string
  @IsOptional() @IsString() @MaxLength(300) note?: string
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
  @IsOptional() @IsDateString() dueDate?: string
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => InvoiceItemDto)
  items!: InvoiceItemDto[]
  @IsUUID() idempotencyKey!: string
}

export class CreateSalesOrderDto {
  @IsUUID() dealerId!: string
  @IsOptional() @IsUUID() warehouseId?: string
  @IsOptional() @IsDateString() expectedDeliveryDate?: string
  @IsOptional() @IsString() @MaxLength(500) remarks?: string
  @IsOptional() @IsBoolean() submit = true
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => InvoiceItemDto)
  items!: InvoiceItemDto[]
  @IsUUID() idempotencyKey!: string
}

export class ConvertOrderLineDto {
  @IsUUID() orderItemId!: string
  @IsString() @Matches(QUANTITY_PATTERN) quantity!: string
  @IsOptional() @IsInt() @Min(0) @Max(10000) discountBasisPoints?: number
}

export class ConvertSalesOrderDto {
  @IsOptional() @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => ConvertOrderLineDto)
  items?: ConvertOrderLineDto[]
  @IsOptional() @IsDateString() dueDate?: string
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

export class ReverseTransactionDto {
  @IsString() @MinLength(2) @MaxLength(500) reason!: string
  @IsOptional() @IsUUID() idempotencyKey?: string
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
  @IsOptional() @IsUUID() dealerId?: string
  @IsOptional() @IsString() @MaxLength(120) search?: string
}

export class InvoiceQueryDto extends PaginationDto {
  @IsOptional() @IsEnum(InvoiceStatus) status?: InvoiceStatus
}

export class PaymentQueryDto extends PaginationDto {
  @IsOptional() @IsEnum(PaymentStatus) status?: PaymentStatus
}

export class ReturnQueryDto extends PaginationDto {
  @IsOptional() @IsEnum(ReturnStatus) status?: ReturnStatus
}

export class SalesOrderQueryDto extends PaginationDto {
  @IsOptional() @IsEnum(SalesOrderStatus) status?: SalesOrderStatus
}
