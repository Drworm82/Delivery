import { IsNumber, IsOptional, IsString, IsBoolean } from 'class-validator'

export class UpdateStoreConfigDto {
  @IsOptional()
  @IsNumber()
  baseDeliveryFee?: number

  @IsOptional()
  @IsNumber()
  feePerKm?: number

  @IsOptional()
  @IsNumber()
  feePerKg?: number

  @IsOptional()
  @IsNumber()
  maxDeliveryDistanceKm?: number

  @IsOptional()
  @IsNumber()
  maxActiveDeliveries?: number

  @IsOptional()
  @IsBoolean()
  acceptsCash?: boolean

  @IsOptional()
  @IsBoolean()
  acceptsCard?: boolean

  @IsOptional()
  @IsNumber()
  latitude?: number

  @IsOptional()
  @IsNumber()
  longitude?: number

  @IsOptional()
  @IsString()
  opensAt?: string

  @IsOptional()
  @IsString()
  closesAt?: string

  @IsOptional()
  @IsString()
  activeDays?: string
}
