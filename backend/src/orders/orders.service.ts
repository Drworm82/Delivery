import {
  Injectable,
  BadRequestException,
} from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class OrdersService {

  constructor(
    private prisma: PrismaService,
  ) {}

  /* #########################################################
     CREATE
   ######################################################### */

  async create(
    data: any,
    storeId?: string,
  ) {

    if (!data.items?.length) {

      throw new BadRequestException(
        'No items provided'
      )
    }

    const productIds =
      data.items.map(

        (item) =>
          item.productId
      )

    const productWhere: any = {

      id: {

        in: productIds,
      },
    }

    if (storeId) {

      productWhere.storeId = storeId
    }

    const products =
      await this.prisma.product.findMany({

        where: productWhere,
      })

    let total = 0

    const orderItems =
      data.items.map(

        (item) => {

          const product =
            products.find(

              (p) =>
                p.id === item.productId
            )

          if (!product) {

            throw new BadRequestException(

              `Product not found: ${item.productId}`
            )
          }

          if (
            product.stock <
            item.quantity
          ) {

            throw new BadRequestException(

              `Not enough stock for ${product.name}`
            )
          }

          total += (
            product.price *
            item.quantity
          )

          return {

            productId:
              product.id,

            quantity:
              item.quantity,

            price:
              product.price,
          }
        },
      )

    const order =
      await this.prisma.order.create({

        data: {

          customer:
            data.customer,

          address:
            data.address,

          total,

          status: 'PENDING',

          pickupCode:

            Math.floor(

              1000
              +
              Math.random()
              * 9000

            ).toString(),

          ...(storeId && {
            storeId,
          }),

          items: {

            create:
              orderItems,
          },
        },

        include: {

          items: true,
        },
      })

    for (const item of orderItems) {

      await this.prisma.product.update({

        where: {

          id:
            item.productId,
        },

        data: {

          stock: {

            decrement:
              item.quantity,
          },
        },
      })
    }

    return order
  }

  /* #########################################################
     FIND ALL
   ######################################################### */

  async findAll(
    storeId?: string,
  ) {

    const where: any = {}

    if (storeId) {

      where.storeId = storeId
    }

    return this.prisma.order.findMany({

      where,

      include: {

        interests: true,

        items: {

          include: {

            product: true,
          },
        },
      },

      orderBy: {

        createdAt:
          'desc',
      },
    })
  }

  /* #########################################################
     ADD INTEREST
  ######################################################### */

  async addInterest(
    orderId: string,
    data: any,
    storeId?: string,
  ) {

    const where: any = { orderId, driverId: data.driverId }

    if (storeId) {
      where.storeId = storeId
    }

    const existingInterest =

      await this.prisma.orderInterest.findFirst({ where })

    if (existingInterest) {

      return existingInterest
    }

    return this.prisma.orderInterest.create({

      data: {

        orderId,

        driverId:
          data.driverId,

        driverName:
          data.driverName,

        driverVehicle:
          data.driverVehicle,

        ...(storeId && { storeId }),
      },
    })
  }

  /* #########################################################
     UPDATE STATUS
  ######################################################### */

  async updateStatus(
    id: string,
    status: string,
    storeId?: string,
  ) {

    const where: any = { id }

    if (storeId) {
      where.storeId = storeId
    }

    return this.prisma.order.update({

      where,

      data: {

        status,
      },
    })
  }

  /* #########################################################
     FULL UPDATE
  ######################################################### */

  async update(
    id: string,
    data: any,
    storeId?: string,
  ) {

    const where: any = { id }

    if (storeId) {
      where.storeId = storeId
    }

    return this.prisma.order.update({

      where,

      data,
    })
  }

  /* #########################################################
     DELETE
  ######################################################### */

  async remove(
    id: string,
    storeId?: string,
  ) {

    const where: any = { orderId: id }

    if (storeId) {
      where.storeId = storeId
    }

    await this.prisma.orderInterest.deleteMany({ where })

    await this.prisma.orderItem.deleteMany({

      where: {

        orderId:
          id,
      },
    })

    const orderWhere: any = { id }

    if (storeId) {
      orderWhere.storeId = storeId
    }

    return this.prisma.order.delete({

      where: orderWhere,
    })
  }
}
