import { PriceChannel } from '@prisma/client'
import { IsBoolean, IsDateString, IsEnum, IsInt, IsNumberString, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator'

export class SkuCreateDto {
  @IsString() @MinLength(1) @MaxLength(64) unitId!: string
  @IsNumberString() @Matches(/^\d{1,12}(\.\d{1,3})?$/) packSize!: string
  @IsInt() @Min(1) @Max(1000000) unitsPerCarton!: number
  @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) mrpPaise!: number
  @IsOptional() @IsString() @MaxLength(64) barcode?: string
  @IsOptional() @IsString() packagingTypeId?: string
}

export class SkuUpdateDto {
  @IsInt() @Min(1) version!: number
  @IsOptional() @IsBoolean() active?: boolean
  @IsOptional() @IsString() @MaxLength(64) barcode?: string
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) mrpPaise?: number
}

export class CatalogNameDto {
  @IsString() @MinLength(1) @MaxLength(120) name!: string
}

export class UnitCreateDto extends CatalogNameDto {
  @IsString() @MinLength(1) @MaxLength(12) code!: string
}

export class PriceCreateDto {
  @IsString() skuId!: string
  @IsEnum(PriceChannel) channel!: PriceChannel
  @IsOptional() @IsString() customerId?: string
  @IsNumberString() @Matches(/^\d{1,12}(\.\d{1,3})?$/) minimumQuantity!: string
  @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) pricePaise!: number
  @IsDateString() effectiveFrom!: string
  @IsOptional() @IsDateString() effectiveTo?: string
  @IsBoolean() taxInclusive!: boolean
  @IsString() @MinLength(1) @MaxLength(300) reason!: string
}

export class ConversionDto {
  @IsString() fromUnitId!: string
  @IsString() toUnitId!: string
  @IsNumberString() @Matches(/^\d{1,11}(\.\d{1,6})?$/) multiplier!: string
}

export class TaxCreateDto {
  @IsString() productId!: string
  @IsString() @MinLength(1) @MaxLength(16) hsnCode!: string
  @IsString() @MinLength(1) @MaxLength(100) classification!: string
  @IsNumberString() @Matches(/^\d{1,3}(\.\d{1,4})?$/) gstRate!: string
  @IsNumberString() @Matches(/^\d{1,3}(\.\d{1,4})?$/) cgstRate!: string
  @IsNumberString() @Matches(/^\d{1,3}(\.\d{1,4})?$/) sgstRate!: string
  @IsNumberString() @Matches(/^\d{1,3}(\.\d{1,4})?$/) igstRate!: string
  @IsNumberString() @Matches(/^\d{1,3}(\.\d{1,4})?$/) cessRate!: string
  @IsDateString() effectiveFrom!: string
}
