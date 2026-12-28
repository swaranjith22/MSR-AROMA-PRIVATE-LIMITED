import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator'

export class LoginDto {
  @IsString()
  @MinLength(3)
  @MaxLength(254)
  email!: string

  @IsString()
  @MinLength(1)
  @MaxLength(256)
  password!: string

  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean
}

export class ForgotPasswordDto {
  @IsEmail()
  @MaxLength(254)
  email!: string
}

export class ResetPasswordDto {
  @IsString()
  @MinLength(32)
  @MaxLength(256)
  token!: string

  @IsString()
  @MinLength(12)
  @MaxLength(128)
  newPassword!: string
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  currentPassword!: string

  @IsString()
  @MinLength(6)
  @MaxLength(128)
  newPassword!: string
}
