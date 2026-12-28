import { IsBoolean, IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator'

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

export class ChallengeDto {
  @IsString()
  @MinLength(20)
  @MaxLength(2048)
  challengeToken!: string
}

export class MfaCodeDto {
  @IsOptional()
  @IsString()
  @MinLength(20)
  @MaxLength(2048)
  challengeToken?: string

  @IsString()
  @Matches(/^\d{6}$/, { message: 'Authenticator code must be exactly six digits.' })
  code!: string
}

export class RecoveryDto extends ChallengeDto {
  @IsString()
  @MinLength(8)
  @MaxLength(32)
  recoveryCode!: string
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

export class MfaSetupDto {
  @IsOptional()
  @IsString()
  @MinLength(20)
  @MaxLength(2048)
  challengeToken?: string
}

export class MfaDisableDto {
  @IsString()
  @Matches(/^\d{6}$/, { message: 'Authenticator code must be exactly six digits.' })
  code!: string
}
