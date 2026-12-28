import { Type } from 'class-transformer'
import { IsDateString, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator'

export class ReportQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1000) page = 1
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1000) limit = 50
  @IsOptional() @IsDateString() fromDate?: string
  @IsOptional() @IsDateString() toDate?: string
  @IsOptional() @IsUUID() dealerId?: string
  @IsOptional() @IsUUID() employeeId?: string
  @IsOptional() @IsUUID() warehouseId?: string
  @IsOptional() @IsUUID() productId?: string
  @IsOptional() @IsString() @MaxLength(120) search?: string
}
