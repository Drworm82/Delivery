import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
  BadRequestException,
  ForbiddenException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { UserRole } from '@prisma/client'

import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard'
import { RolesGuard } from '../auth/guard/roles.guard'
import { Roles } from '../auth/decorator/roles.decorator'

import { OrdersService } from './orders.service'

@Controller('orders')
export class OrdersController {

  constructor(
    private readonly ordersService: OrdersService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.STORE_ADMIN)
  create(
    @Req() req: any,
    @Body() body: any,
  ) {

    return this.ordersService.create(
      body,
      req.user?.storeId,
    )
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.STORE_ADMIN,
    UserRole.DRIVER,
  )
  async findAll(
    @Req() req: any,
  ) {
    if (req.user?.role === 'DRIVER') {
      const [orders, hasBoost] = await Promise.all([
        this.ordersService.findAll(undefined, { maxWeightKg: req.user.maxWeightKg ?? 999, driverId: req.user.id }),
        this.ordersService.hasActiveBoost(req.user.id),
      ])
      return { orders, _boostActive: hasBoost }
    }

    if (req.user?.role === 'SUPER_ADMIN' || req.user?.role === 'STORE_ADMIN') {
      return this.ordersService.findAll(req.user?.storeId ?? undefined)
    }

    return this.ordersService.findAll()
  }

  @Get('tracking/:token')
  async getTracking(
    @Param('token') token: string
  ) {
    const order = await this.ordersService.findByTrackingToken(token)

    if (!order) {
      throw new NotFoundException('Order not found')
    }

    return {
      id: order.id,
      customer: order.customer,
      address: order.address,
      status: order.status,
      driverName: order.driverName,
      driverVehicle: order.driverVehicle,
      deliveryLatitude: order.deliveryLatitude,
      deliveryLongitude: order.deliveryLongitude,
      driverLatitude: order.driverLatitude,
      driverLongitude: order.driverLongitude,
      lastDriverLocationAt: order.lastDriverLocationAt,
      pickedUpAt: order.pickedUpAt,
      deliveredAt: order.deliveredAt,
      deliveredTo: order.deliveredTo,
      eta: order.pickedUpAt && order.estimatedDeliveryMinutes
        ? new Date(
            order.pickedUpAt.getTime() +
            order.estimatedDeliveryMinutes * 60 * 1000
          )
        : null,

      items: (order.items ?? []).map(i => ({
        name: i.product.name,
        quantity: i.quantity,
        price: i.price,
      })),

      trackingToken: order.trackingToken,
    }
  }

  @Post(':id/claim')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DRIVER)
  async claim(
    @Req() req: any,
    @Param('id') id: string,
  ) {
    return this.ordersService.claim(id, req.user)
  }

  @Post(':id/interests')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DRIVER)
  addInterest(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: any,
  ) {
    if (req.user?.role === 'DRIVER') {

      const allowed: string[] = []

      Object.keys(body).forEach((k: string) => {
        if (!allowed.includes(k)) {
          delete (body as any)[k]
        }
      })

      body.driverId = req.user.id
      body.driverName = req.user.name
      body.driverVehicle = req.user.vehicle
    }

    return this.ordersService.addInterest(id, body)
  }

  @Post(':id/confirm-delivery')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DRIVER)
  async confirmDelivery(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { code: string; deliveredTo?: string },
  ) {

    if (req.user.role !== 'DRIVER') {
      throw new ForbiddenException('Only drivers can confirm delivery')
    }

    return this.ordersService.confirmDelivery(
      id,
      req.user.id,
      body.code,
      body.deliveredTo,
    )
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.STORE_ADMIN,
  )
  updateStatus(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: any,
  ) {

    if (req.user?.role === 'SUPER_ADMIN') {
      return this.ordersService.updateStatus(
        id,
        body.status,
      )
    }

    return this.ordersService.updateStatus(
      id,
      body.status,
      req.user?.storeId ?? undefined,
    )
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.STORE_ADMIN,
    UserRole.DRIVER,
  )
  update(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: any,
  ) {

    if (req.user?.role === 'DRIVER') {

      const allowed = ['status']

      Object.keys(body).forEach(k => {
        if (!allowed.includes(k)) {
          delete body[k]
        }
      })

      body.driverId = req.user.id
      body.driverName = req.user.name
      body.driverVehicle = req.user.vehicle
    }

    return this.ordersService.update(
      id,
      body,
      req.user?.storeId,
      req.user,
    )
  }

  @Post(':id/cancel-driver')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DRIVER)
  cancelDriverAssignment(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { reason: string; notes?: string },
  ) {

    return this.ordersService.cancelDriverAssignment(
      id,
      {
        driverId: req.user.id,
        reason: body.reason,
        notes: body.notes,
      },
      req.user,
    )
  }

  @Patch(':id/store-cancel')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.STORE_ADMIN,
  )
  storeCancel(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { reason: string; notes?: string },
  ) {
    return this.ordersService.storeCancel(
      id,
      { reason: body.reason, notes: body.notes },
      req.user?.storeId ?? undefined,
      req.user,
    )
  }

  @Get('driver/:driverId/history')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.STORE_ADMIN,
    UserRole.DRIVER,
  )
  driverHistory(
    @Req() req: any,
    @Param('driverId') driverId: string,
  ) {

    if (req.user?.role === 'DRIVER') {
      driverId = req.user.id
    }

    return this.ordersService.getDriverHistory(driverId)
  }

  @Get('store-metrics')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.STORE_ADMIN,
  )
  async storeMetrics(
    @Req() req: any,
  ) {

    if (req.user?.role === 'STORE_ADMIN') {
      return this.ordersService.getStoreMetrics(req.user.storeId)
    }

    return this.ordersService.getStoreMetrics()
  }

  @Get('store-drivers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.STORE_ADMIN,
  )
  async storeDrivers(
    @Req() req: any,
  ) {

    if (req.user?.role === 'STORE_ADMIN') {
      return this.ordersService.getStoreDrivers(req.user.storeId)
    }

    return this.ordersService.getStoreDrivers()
  }

  @Get('stale')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async staleOrders() {

    return this.ordersService.getStaleOrders()
  }

  @Get('driver-risk/:driverId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.STORE_ADMIN,
  )
  async driverRisk(
    @Req() req: any,
    @Param('driverId') driverId: string,
  ) {

    return this.ordersService.getDriverRiskSignals(driverId)
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.STORE_ADMIN,
  )
  remove(
    @Req() req: any,
    @Param('id') id: string,
  ) {

    if (req.user?.role === 'SUPER_ADMIN') {
      return this.ordersService.remove(id)
    }

    return this.ordersService.remove(
      id,
      req.user?.storeId ?? undefined,
    )
  }
}
