import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common'

import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard'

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
  @UseGuards(JwtAuthGuard)
  findAll(
    @Req() req: any,
  ) {
    if (req.user?.role === 'SUPER_ADMIN') {
      return this.ordersService.findAll()
    }
    return this.ordersService.findAll(req.user?.storeId ?? undefined)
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
  @UseGuards(JwtAuthGuard)
  updateStatus(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: any,
  ) {
    if (req.user?.role === 'SUPER_ADMIN') {
      return this.ordersService.updateStatus(id, body.status)
    }
    return this.ordersService.updateStatus(id, body.status, req.user?.storeId ?? undefined)
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: any,
  ) {
    if (req.user?.role === 'SUPER_ADMIN') {
      return this.ordersService.update(id, body)
    }
    return this.ordersService.update(id, body, req.user?.storeId ?? undefined)
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(
    @Req() req: any,
    @Param('id') id: string,
  ) {
    if (req.user?.role === 'SUPER_ADMIN') {
      return this.ordersService.remove(id)
    }
    return this.ordersService.remove(id, req.user?.storeId ?? undefined)
  }
}
