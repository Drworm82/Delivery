import {
  IsEmail,
  IsNumber,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator'

export class RegisterDriverDto {

  @IsEmail()
  email: string

  @IsString()
  @MinLength(6)
  password: string

  @IsString()
  name: string

  @IsString()
  vehicle: string

  @IsOptional()
  @IsString()
  phone?: string

  @IsOptional()
  @IsNumber()
  maxWeightKg?: number

  @IsOptional()
  @IsString()
  inviteToken?: string
}
