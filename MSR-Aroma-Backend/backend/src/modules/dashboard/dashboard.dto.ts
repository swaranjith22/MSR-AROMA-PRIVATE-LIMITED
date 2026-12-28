import { IsDateString, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator'

export class DashboardQueryDto {
  @IsOptional()
  @IsIn(['today', 'yesterday', 'this_week', 'this_month', 'this_quarter', 'financial_year', 'all_time', 'custom'])
  datePreset?: string

  @IsOptional() @IsDateString() fromDate?: string
  @IsOptional() @IsDateString() toDate?: string
  @IsOptional() @IsString() @MaxLength(20) financialYear?: string
  @IsOptional() @IsString() @MaxLength(100) state?: string
  @IsOptional() @IsString() @MaxLength(100) district?: string
  @IsOptional() @IsUUID() employeeId?: string
  @IsOptional() @IsUUID() dealerId?: string
  @IsOptional() @IsUUID() productId?: string
  @IsOptional() @IsUUID() warehouseId?: string
}
