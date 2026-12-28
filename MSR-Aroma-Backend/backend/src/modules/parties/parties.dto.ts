import { OpeningBalanceDirection, PartyKind, PriceChannel } from '@prisma/client'
import { Type } from 'class-transformer'
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator'

const PHONE_PATTERN = /^\+?[0-9 ()-]{8,24}$/
const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

class PartyFieldsDto {
  @IsOptional() @IsString() @MaxLength(120) contactPerson?: string
  @IsOptional() @IsString() @Matches(PHONE_PATTERN) mobile?: string
  @IsOptional() @IsString() @Matches(PHONE_PATTERN) alternateMobile?: string
  @IsOptional() @IsEmail() @MaxLength(254) email?: string
  @IsOptional() @IsString() @Matches(GSTIN_PATTERN) gstin?: string
  @IsOptional() @IsString() @MaxLength(1000) billingAddress?: string
  @IsOptional() @IsString() @MaxLength(1000) shippingAddress?: string
  @IsOptional() @IsString() @MaxLength(100) state?: string
  @IsOptional() @IsString() @MaxLength(100) district?: string
  @IsOptional() @IsString() @MaxLength(100) city?: string
  @IsOptional() @IsString() @Matches(/^\d{6}$/) pincode?: string
  @IsOptional() @IsString() @MaxLength(100) territory?: string
  @IsOptional() @IsEnum(PartyKind) dealerType?: PartyKind
  @IsOptional() @IsString() @MaxLength(36) assignedTo?: string
  @IsOptional() @IsString() @MaxLength(36) parentPartyId?: string
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) openingBalancePaise?: number
  @IsOptional() @IsEnum(OpeningBalanceDirection) openingBalanceDirection?: OpeningBalanceDirection
  @IsOptional() @IsDateString() openingBalanceDate?: string
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) creditLimitPaise?: number
  @IsOptional() @IsInt() @Min(0) @Max(365) paymentTermsDays?: number
  @IsOptional() @IsEnum(PriceChannel) pricingCategory?: PriceChannel
}

export class CreatePartyDto extends PartyFieldsDto {
  @IsString() @MinLength(2) @MaxLength(200) businessName!: string
}

export class UpdatePartyDto extends PartyFieldsDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(200) businessName?: string
  @IsInt() @Min(1) version!: number
  @IsOptional() @IsIn([true, false]) active?: boolean
}

export class PartySearchDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100000) page = 1
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 25
  @IsOptional() @IsString() @MaxLength(120) search?: string
  @IsOptional() @IsString() @MaxLength(100) state?: string
  @IsOptional() @IsString() @MaxLength(100) district?: string
  @IsOptional() @IsString() @MaxLength(100) territory?: string
  @IsOptional() @IsString() @MaxLength(36) assignedTo?: string
  @IsOptional() @IsEnum(PartyKind) dealerType?: PartyKind
  @IsOptional() @IsIn(['true', 'false']) active?: string
}
