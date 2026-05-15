import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common'

import { OrdersService } from './orders.service'

@Controller('orders')
export class OrdersController {

  constructor(
    private readonly ordersService: OrdersService,
  ) {}

  @Post()
  create(
    @Body() body: any,
  ) {

    return this.ordersService.create(body)
  }

  @Get()
  findAll() {

    return this.ordersService.findAll()
  }

  @Post(':id/interests')
  addInterest(

    @Param('id') id: string,

    @Body() body: any,
  ) {

    return this.ordersService.addInterest(
      id,
      body,
    )
  }

  @Patch(':id/status')
  updateStatus(

    @Param('id') id: string,

    @Body() body: any,
  ) {

    return this.ordersService.updateStatus(
      id,
      body.status,
    )
  }

  @Patch(':id')
  update(

    @Param('id') id: string,

    @Body() body: any,
  ) {

    return this.ordersService.update(
      id,
      body,
    )
  }

  @Delete(':id')
  remove(
    @Param('id') id: string,
  ) {

    return this.ordersService.remove(id)
  }
}
