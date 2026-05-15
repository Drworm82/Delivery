import {

  IsBoolean,

  IsNumber,

  IsOptional,

  IsString,

} from 'class-validator'

export class CreateProductDto {

  /* #######################################################
     BASIC INFO
  ####################################################### */

  @IsString()
  name: string

  @IsOptional()
  @IsString()
  description?: string

  @IsOptional()
  @IsString()
  category?: string

  /* #######################################################
     PRICING
  ####################################################### */

  @IsNumber()
  price: number
  @IsOptional()
  @IsNumber()
  weightKg?: number

  /* #######################################################
     INVENTORY
  ####################################################### */

  @IsNumber()
  stock: number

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
