import { ProductKind } from '@prisma/client'
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator'

export class CreateProductDto {
  @IsString() @MinLength(1) @MaxLength(160) name!: string
  @IsEnum(ProductKind) kind!: ProductKind
  @IsOptional() @IsString() @MaxLength(2000) description?: string
  @IsOptional() @IsString() @MaxLength(2048) imageReference?: string
  @IsOptional() @IsString() categoryId?: string
  @IsOptional() @IsString() brandId?: string
}

export class UpdateProductDto {
  @IsInt() @Min(1) version!: number
  @IsOptional() @IsString() @MinLength(1) @MaxLength(160) name?: string
  @IsOptional() @IsEnum(ProductKind) kind?: ProductKind
  @IsOptional() @IsString() @MaxLength(2000) description?: string
  @IsOptional() @IsString() @MaxLength(2048) imageReference?: string
}

export class ProductStatusDto {
  @IsInt() @Min(1) version!: number
  @IsBoolean() active!: boolean
}
