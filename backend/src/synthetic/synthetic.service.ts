import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { OrdersService } from '../orders/orders.service';

@Injectable()
export class SyntheticService {

  constructor(
    private readonly prisma: PrismaService,
    private readonly ordersService: OrdersService,
  ) {}

  async run(body: {
    storeId: string
    phone?: string
  }) {

    if (!body.storeId) {

      throw new BadRequestException(
        'storeId required'
      )
    }

    const driver =
      await this.prisma.user.findFirst({

        where: {
          role: 'DRIVER',
          isAvailable: true,
        }
      })

    if (!driver) {

      throw new BadRequestException(
        'No available driver'
      )
    }

    const order =
      await this.ordersService.create({

        customer:
          '[SYNTHETIC] Health Check',

        customerName:
          '[SYNTHETIC] Health Check',

        customerPhone:
          body.phone ?? '525500000000',

        address:
          '[SYNTHETIC] Internal Test',

        deliveryAddress:
          '[SYNTHETIC] Internal Test',

        deliveryInstructions:
          '[SYNTHETIC_TEST]',

        items: [
          {
            productId: 'cmpacqfcc0006dp7afzmvrjxp',
            quantity: 1,
          }
        ],

      }, body.storeId)

    await this.ordersService.claim(
      order.id,
      {
        id: driver.id,
      } as any,
    )

    await this.prisma.order.update({

      where: {
        id: order.id
      },

      data: {
        status: 'picked_up'
      }
    })

    const refreshed =
      await this.prisma.order.findUnique({

        where: {
          id: order.id
        }
      })

    return {

      success: true,

      orderId:
        refreshed?.id,

      trackingToken:
        refreshed?.trackingToken,

      deliveryCode:
        refreshed?.deliveryCode,

      driver: {
        id: driver.id,
        name: driver.name,
      }
    }
  }

  async confirm(body: {
    orderId: string
    driverId: string
    deliveryCode: string
  }) {

    const result =
      await this.ordersService.confirmDelivery(

        body.orderId,
        body.driverId,
        body.deliveryCode,
      )

    return {
      success: true,
      result,
    }
  }
}
