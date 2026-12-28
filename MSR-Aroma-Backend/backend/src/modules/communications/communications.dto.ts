import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator'

export class CreateCommunicationTemplateDto {
  @IsString() @MinLength(2) @MaxLength(100) name!: string
  @IsIn(['PAYMENT_REMINDER', 'INVOICE_SHARE', 'RECEIPT_SHARE', 'STATEMENT_SHARE', 'GENERAL'])
  category!: string
  @IsOptional() @IsString() @MaxLength(160) subject?: string
  @IsString() @MinLength(5) @MaxLength(2000) body!: string
}

export class UpdateCommunicationTemplateDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(100) name?: string
  @IsOptional() @IsString() @MaxLength(160) subject?: string
  @IsOptional() @IsString() @MinLength(5) @MaxLength(2000) body?: string
  @IsOptional() @IsBoolean() active?: boolean
}

export class LogCommunicationDto {
  @IsUUID() dealerId!: string
  @IsOptional() @IsUUID() templateId?: string
  @IsIn(['PAYMENT_REMINDER', 'INVOICE_SHARE', 'RECEIPT_SHARE', 'STATEMENT_SHARE', 'GENERAL'])
  category!: string
  @IsString() @Matches(/^\+?[0-9 ()-]{8,24}$/) recipientPhone!: string
  @IsString() @MinLength(2) @MaxLength(2000) message!: string
  @IsOptional() @IsString() @MaxLength(40) referenceType?: string
  @IsOptional() @IsString() @MaxLength(64) referenceId?: string
  @IsOptional() @IsIn(['PREPARED', 'LAUNCHED_WHATSAPP']) status?: 'PREPARED' | 'LAUNCHED_WHATSAPP'
}
