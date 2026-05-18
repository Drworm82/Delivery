import { Injectable } from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service'
import { OrdersService } from '../orders/orders.service'

@Injectable()
export class UsersService {

  constructor(
    private prisma: PrismaService,
    private ordersService: OrdersService,
  ) {}

  /* #########################################################
     GET ALL DRIVERS (SUPER_ADMIN only)
   ######################################################### */

  async findAllDrivers() {

    const users =
      await this.prisma.user.findMany({

        where: { role: 'DRIVER' },

        select: {
          id: true,
          name: true,
          email: true,
          vehicle: true,
          isAvailable: true,
          maxWeightKg: true,
          createdAt: true,
        },

        orderBy: {
          name: 'asc',
        },
      })

    const driverIds =
      users.map(u => u.id)

    if (driverIds.length === 0) {
      return users
    }

    const groupBy =
      await this.prisma.order.groupBy({

        by: ['driverId'],

        where: {
          driverId: { in: driverIds },
        },

        _count: true,
      })

    const countMap = new Map(
      groupBy.map(g => [g.driverId, g._count]),
    )

    return users.map(user => ({

      ...user,
      totalOrders:
        countMap.get(user.id) ?? 0,
    }))
  }

  /* #########################################################
     GET DRIVER METRICS (delegates to OrdersService)
   ######################################################### */

  async getDriverMetrics(
    driverId: string,
  ) {

    return this.ordersService.getDriverMetrics(driverId)
  }
}
