import {

  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Param,
  Post,

} from '@nestjs/common'

import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  async findAll() {
    return this.productsService.findAll();
  }

  @Post()
  async create(@Body() data: CreateProductDto) {
    return this.productsService.create(data);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() data: UpdateProductDto,
  ) {
    return this.productsService.update(
      id,
      data,
    )
  }

  /* #########################################################
     DELETE PRODUCT
  ######################################################### */

  @Delete(':id')
  async delete(

    @Param('id')
    id: string,
  ) {

    return this.productsService.delete(id)
  }
}
