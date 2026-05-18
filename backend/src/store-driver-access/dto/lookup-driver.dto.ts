import { IsEmail, IsOptional, IsString } from 'class-validator'

export class LookupDriverDto {
  @IsOptional()
  @IsEmail()
  email?: string

  @IsOptional()
  @IsString()
  phone?: string
}
