import { Role } from '@prisma/client'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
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
} from 'class-validator'

const INTEGER_PAISE_PATTERN = /^\d{1,16}$/

export class EmployeeListQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100000) page = 1
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 25
  @IsOptional() @IsString() @MaxLength(120) search?: string
  @IsOptional() @IsEnum(Role) role?: Role
  @IsOptional() @IsString() @MaxLength(100) department?: string
  @IsOptional() @IsString() @MaxLength(100) territory?: string
  @IsOptional() @IsIn(['active', 'inactive']) status?: 'active' | 'inactive'
  @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}$/) yearMonth?: string
}

export class CreateEmployeeDto {
  @IsEmail() @MaxLength(254) email!: string
  @IsString() @MinLength(2) @MaxLength(160) name!: string
  @IsEnum(Role) role!: Role
  @IsOptional() @IsString() @MaxLength(32) employeeId?: string
  @IsOptional() @IsString() @MaxLength(32) mobile?: string
  @IsOptional() @IsString() @MaxLength(100) designation?: string
  @IsOptional() @IsString() @MaxLength(100) department?: string
  @IsOptional() @IsString() @MaxLength(100) branch?: string
  @IsOptional() @IsString() @MaxLength(100) territory?: string
  @IsOptional() @IsUUID() reportingManagerId?: string
  @IsOptional() @IsDateString() joiningDate?: string
  @IsOptional() @IsString() @Matches(INTEGER_PAISE_PATTERN) monthlyTargetPaise?: string
  @IsOptional() @IsArray() @ArrayMaxSize(500) @IsUUID('all', { each: true }) dealerIds?: string[]
  @IsOptional() @IsArray() @ArrayMaxSize(100) @IsString({ each: true }) territoryIds?: string[]
}

export class UpdateEmployeeDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(160) name?: string
  @IsOptional() @IsString() @MaxLength(32) employeeId?: string
  @IsOptional() @IsString() @MaxLength(32) mobile?: string
  @IsOptional() @IsString() @MaxLength(100) designation?: string
  @IsOptional() @IsString() @MaxLength(100) department?: string
  @IsOptional() @IsString() @MaxLength(100) branch?: string
  @IsOptional() @IsString() @MaxLength(100) territory?: string
  @IsOptional() @IsUUID() reportingManagerId?: string | null
  @IsOptional() @IsDateString() joiningDate?: string | null
  @IsOptional() @IsString() @Matches(INTEGER_PAISE_PATTERN) monthlyTargetPaise?: string
  @IsOptional() @IsBoolean() active?: boolean
  @IsOptional() @IsArray() @ArrayMaxSize(500) @IsUUID('all', { each: true }) dealerIds?: string[]
  @IsOptional() @IsArray() @ArrayMaxSize(100) @IsString({ each: true }) territoryIds?: string[]
}

export class UpdateEmployeeTargetDto {
  @IsString() @Matches(INTEGER_PAISE_PATTERN) monthlyTargetPaise!: string
  @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}$/) yearMonth?: string
}

export class AssignEmployeeDealersDto {
  @IsArray() @ArrayMaxSize(500) @IsUUID('all', { each: true }) dealerIds!: string[]
  @IsOptional() @IsBoolean() makePrimaryOwner?: boolean
}

export class EmployeeSummaryQueryDto {
  @IsOptional() @IsString() @IsIn(['today', 'yesterday', 'this_week', 'this_month', 'last_month', 'financial_year', 'all_time', 'custom'])
  datePreset?: string
  @IsOptional() @IsDateString() fromDate?: string
  @IsOptional() @IsDateString() toDate?: string
}
