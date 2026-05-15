import {

  IsBoolean,

  IsNumber,

  IsOptional,

  IsString,

} from 'class-validator'

export class UpdateProductDto {

  /* #######################################################
     BASIC INFO
  ####################################################### */

  @IsOptional()
  @IsString()
  name?: string

  @IsOptional()
  @IsString()
  description?: string

  @IsOptional()
  @IsString()
  category?: string

  /* #######################################################
     PRICING
  ####################################################### */

  @IsOptional()
  @IsNumber()
  price?: number
  @IsOptional()
  @IsNumber()
  weightKg?: number

  /* #######################################################
     INVENTORY
  ####################################################### */

  @IsOptional()
  @IsNumber()
  stock?: number

  @IsOptional()
  @IsBoolean()
  active?: boolean

  /* #######################################################
     MEDIA
  ####################################################### */

  @IsOptional()
  @IsString()
  imageUrl?: string
}
