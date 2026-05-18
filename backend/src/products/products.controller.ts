import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common'

import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard'

import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(@Req() req: any) {
    if (req.user?.role === 'STORE_ADMIN') {
      return this.productsService.findAll(req.user.storeId)
    }
    return this.productsService.findAll();
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Req() req: any, @Body() data: CreateProductDto) {
    if (req.user?.role === 'SUPER_ADMIN') {
      return this.productsService.create(data)
    }
    return this.productsService.create(data, req.user?.storeId ?? undefined)
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Req() req: any,
    @Param('id') id: string,
    @Body() data: UpdateProductDto,
  ) {
    if (req.user?.role === 'SUPER_ADMIN') {
      return this.productsService.update(id, data)
    }
    return this.productsService.update(id, data, req.user?.storeId ?? undefined)
  }

  /* #########################################################
     DELETE PRODUCT
  ######################################################### */

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async delete(
    @Req() req: any,
    @Param('id')
    id: string,
  ) {
    if (req.user?.role === 'SUPER_ADMIN') {
      return this.productsService.delete(id)
    }
    return this.productsService.delete(id, req.user?.storeId ?? undefined)
  }
}
