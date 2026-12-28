import { Role, PermissionAction } from '@prisma/client'
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator'

export class CreateUserDto {
  @IsEmail()
  @MaxLength(254)
  email!: string

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name!: string

  @IsEnum(Role)
  role!: Role

  @IsOptional()
  @IsString()
  @MaxLength(32)
  employeeId?: string

  @IsOptional()
  @IsString()
  @MaxLength(32)
  mobile?: string

  @IsOptional()
  @IsString()
  @MaxLength(100)
  designation?: string

  @IsOptional()
  @IsString()
  @MaxLength(100)
  department?: string

  @IsOptional()
  @IsString()
  @MaxLength(100)
  branch?: string

  @IsOptional()
  @IsString()
  @MaxLength(100)
  territory?: string

  @IsOptional()
  @IsString()
  @MaxLength(64)
  reportingManagerId?: string

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  customerIds?: string[]

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  territoryIds?: string[]
}

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name?: string

  @IsOptional()
  @IsString()
  @MaxLength(32)
  mobile?: string

  @IsOptional()
  @IsString()
  @MaxLength(100)
  designation?: string

  @IsOptional()
  @IsString()
  @MaxLength(100)
  department?: string

  @IsOptional()
  @IsString()
  @MaxLength(100)
  branch?: string

  @IsOptional()
  @IsString()
  @MaxLength(100)
  territory?: string

  @IsOptional()
  @IsString()
  @MaxLength(64)
  reportingManagerId?: string

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  customerIds?: string[]

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  territoryIds?: string[]
}

export class UpdateRoleDto {
  @IsEnum(Role)
  role!: Role
}

export class PermissionOverrideDto {
  @IsString()
  @MaxLength(100)
  resource!: string

  @IsEnum(PermissionAction)
  action!: PermissionAction

  @IsBoolean()
  allowed!: boolean
}

export class UpdatePermissionsDto {
  @IsArray()
  @ArrayMaxSize(1000)
  overrides!: PermissionOverrideDto[]
}

export class UpdateRolePermissionsDto {
  @IsArray()
  @ArrayMaxSize(1000)
  @IsString({ each: true })
  permissionIds!: string[]
}
