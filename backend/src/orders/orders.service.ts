import {
  ConflictException,
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { RequestUser } from '../common/interfaces/request-user.interface'
import { StoreDriverAccessService } from '../store-driver-access/store-driver-access.service'
import { StoreConfigService } from '../store-config/store-config.service'
import { haversineDistance } from '../common/haversine'
import { randomBytes, randomInt } from 'crypto'

@Injectable()
export class OrdersService {

  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private storeDriverAccess: StoreDriverAccessService,
    private storeConfig: StoreConfigService,
  ) {}

  /* #########################################################
   FIND BY TRACKING TOKEN
######################################################### */
async findByTrackingToken(token: string) {
  return this.prisma.order.findUnique({
    where: { trackingToken: token },
    select: {
      id: true,
      customer: true,
      address: true,
      status: true,
      driverName: true,
      driverVehicle: true,
      deliveryLatitude: true,
      deliveryLongitude: true,
      driverLatitude: true,
      driverLongitude: true,
      lastDriverLocationAt: true,
      deliveryCode: true,
      
      pickedUpAt: true,
      deliveredAt: true,
      trackingToken: true,
      deliveredTo: true,
      estimatedDeliveryMinutes: true,
      items: {
        select: {
          quantity: true,
          price: true,
          product: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  })
}

  /* #########################################################
     CREATE
   ######################################################### */

  async create(
    data: any,
    storeId?: string,
  ) {

        if (!storeId) {

      throw new BadRequestException(
        'Store ID required'
      )
    }

    if (!data.items?.length) {

      throw new BadRequestException(
        'No items provided'
      )
    }

    /* -----------------------------------------------------
        Fee params from StoreConfig (fallback to defaults)
    ----------------------------------------------------- */

    const feeParams =
      await this.storeConfig.getFeeParams(
        storeId,
      )

    /* -----------------------------------------------------
        Haversine distance (approximate)
    ----------------------------------------------------- */

    let deliveryDistanceKm = 1

    const storeLocation =
      storeId
        ? await this.storeConfig.getStoreLocation(
            storeId,
          )
        : null

    if (
      storeLocation
      && data.deliveryLatitude != null
      && data.deliveryLongitude != null
    ) {
      deliveryDistanceKm =
        haversineDistance(
          storeLocation.latitude,
          storeLocation.longitude,
          Number(data.deliveryLatitude),
          Number(data.deliveryLongitude),
        )
    }

    const deliveryFeeBase = feeParams.base
    const deliveryFeeDistance = deliveryDistanceKm * feeParams.perKm

    const deliveryLatitude =
      data.deliveryLatitude != null
        ? Number(data.deliveryLatitude)
        : null

    const deliveryLongitude =
      data.deliveryLongitude != null
        ? Number(data.deliveryLongitude)
        : null

    const order = await this.prisma.$transaction(async (tx) => {

      let total = 0
      let deliveryWeightKg = 0
      const orderItems: Array<{ productId: string; quantity: number; price: number }> = []

      for (const item of data.items) {

        const product = await tx.product.findUnique({
          where: { id: item.productId, storeId },
        })

        if (!product) {
          throw new BadRequestException(
            `Product not found: ${item.productId}`
          )
        }

        if (product.stock < item.quantity) {
          throw new BadRequestException(
            `Not enough stock for ${product.name}`
          )
        }

        total += product.price * item.quantity
        deliveryWeightKg += (product.weightKg ?? 0) * item.quantity

        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        })

        orderItems.push({
          productId: product.id,
          quantity: item.quantity,
          price: product.price,
        })
      }

      const deliveryFeeWeight = deliveryWeightKg * feeParams.perKg
      const deliveryFeeTotal = deliveryFeeBase + deliveryFeeDistance + deliveryFeeWeight

      return tx.order.create({

        data: {

          customer:
            data.customer,

          customerPhone:
            data.customerPhone
            ?? null,

          deliveryInstructions:
            data.deliveryInstructions
            ?? null,

          address:
            data.address,

          deliveryLatitude,
          deliveryLongitude,

          total,

          status: 'pending_driver',

          pickupCode:

            randomInt(1000, 10000).toString(),

          deliveryCode:

            randomInt(1000, 10000).toString(),

          deliveryFeeBase,
          deliveryFeeDistance,
          deliveryFeeWeight,
          deliveryDistanceKm,
          deliveryWeightKg,
          deliveryFeeTotal,

          paymentMethod:
            data.paymentMethod
            ?? 'cash',

          trackingToken:
            'track_'
            + randomBytes(6)
              .toString('hex'),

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
    })

    return order
  }

  /* #########################################################
     FIND ALL
   ######################################################### */

  async findAll(
    storeId?: string,
    driverFilter?: { maxWeightKg: number; driverId?: string },
  ) {

    const where: any = {}

    if (storeId) {

      where.storeId = storeId
    }

    if (driverFilter) {

      where.OR = [

        {
          status: 'pending_driver',
          driverId: null,
        },

        {
          status: 'ready_for_pickup',
          driverId: null,
        },

        {
          driverId: driverFilter.driverId,
        },

      ]
      
      where.deliveryWeightKg = {
        lte: driverFilter.maxWeightKg,
      }

      if (driverFilter.driverId) {
        const approvedStoreIds = await this.storeDriverAccess.getApprovedStoreIds(driverFilter.driverId)
        if (approvedStoreIds.length === 0) return []
        where.storeId = { in: approvedStoreIds }
      }
    }

    const orders =
      await this.prisma.order.findMany({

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

    /* -------------------------------------------------------
       Sort boosted orders first for drivers
    ------------------------------------------------------- */

    if (driverFilter?.driverId) {

      const activeBoosts =
        await this.prisma.orderInterest
          .findMany({

            where: {
              driverId:
                driverFilter.driverId,
              priorityBoostUntil:
                { gt: new Date() },
            },

            select: {
              orderId: true,
            },
          })

      const boostedIds =
        new Set(
          activeBoosts.map(
            b => b.orderId,
          ),
        )

      orders.sort((a, b) => {

        const aBoosted =
          boostedIds.has(a.id)
            ? 1 : 0

        const bBoosted =
          boostedIds.has(b.id)
            ? 1 : 0

        if (
          aBoosted !== bBoosted
        ) {

          return (
            bBoosted - aBoosted
          )
        }

        return (
          b.createdAt.getTime()
          - a.createdAt.getTime()
        )
      })
    }

    return orders.map(order => ({
  ...order,
  hasCoordinates:
    typeof order.deliveryLatitude === 'number' && typeof order.deliveryLongitude === 'number',
}))
  }

  /* #########################################################
     ADD INTEREST
   ######################################################### */

  async addInterest(
    orderId: string,
    data: any,
    storeId?: string,
  ) {

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { storeId: true },
    })
    if (!order) throw new NotFoundException('Order not found')
    await this.storeDriverAccess.ensureAccess(data.driverId, order.storeId)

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
     CLAIM (atomic dispatch)
   ######################################################### */

  async claim(
    orderId: string,
    driver: RequestUser,
  ) {

    const user =
      await this.prisma.user.findUnique({

        where: { id: driver.id },
      })

    if (!user || !user.isAvailable) {

      throw new BadRequestException(
        'Activa disponibilidad para tomar pedidos',
      )
    }

    /* -------------------------------------------------
        Claim cooldown: if >= 3 claim/cancel in 15 min
    ------------------------------------------------- */

    const claimCancelCount = user.recentClaimCancelCount ?? 0
    const windowStart = user.claimCancelWindowStart

    if (
      claimCancelCount >= 3
      && windowStart
      && (Date.now() - windowStart.getTime()) < 900000
    ) {
      throw new BadRequestException(
        'Demasiadas asignaciones canceladas. Espera 15 minutos.',
      )
    }

    /* -----------------------------------------------------
        Check weight and existing state before atomic lock
    ----------------------------------------------------- */

    const order =
      await this.prisma.order.findUnique({

        where: { id: orderId },
      })

    if (!order) {

      throw new NotFoundException(
        'Order not found',
      )
    }

    const claimableStatuses = ['pending_driver', 'ready_for_pickup']

    if (!claimableStatuses.includes(order.status)) {

      throw new BadRequestException(
        'Order is not available for claiming',
      )
    }

    if (order.driverId) {

      throw new ConflictException(
        'Order already has a driver assigned',
      )
    }

    if (
      order.deliveryWeightKg
      > (user.maxWeightKg ?? 999)
    ) {

      throw new BadRequestException(
        'Pedido excede capacidad del vehículo',
      )
    }

    await this.storeDriverAccess.ensureAccess(driver.id, order.storeId)

    /* -----------------------------------------------------
        Atomic claim via restrictive updateMany
    ----------------------------------------------------- */

    const result =
      await this.prisma.order.updateMany({

        where: {

          id: orderId,
          status: { in: claimableStatuses },
          driverId: null,
        },

        data: {

          status: 'driver_assigned',
          driverId: driver.id,
          driverName: driver.name,
          driverVehicle: driver.vehicle ?? '',
          claimedAt: order.claimedAt ?? new Date(),
        },
      })

    if (result.count === 0) {

      throw new ConflictException(
        'Otro repartidor tomó este pedido',
      )
    }

    /* -------------------------------------------------------
       Update driver telemetry + audit after successful claim
    ------------------------------------------------------- */

    await this.prisma.user.update({

      where: { id: driver.id },

      data: {
        lastActiveAt: new Date(),
        lastClaimAt: new Date(),
      },
    })

    this.audit.log({

      actorUserId: driver.id,
      actorRole: driver.role,
      action: 'order_claimed',
      entityType: 'order',
      entityId: orderId,
      metadata: {
        customer: order.customer,
        storeId: order.storeId,
      },
    })

    /* -------------------------------------------------------
       Consume boost after successful claim
    ------------------------------------------------------- */

    await this.prisma.orderInterest.updateMany({

      where: {

        driverId: driver.id,
        priorityBoostUntil:
          { gt: new Date() },
      },

      data: {

        priorityBoostUntil: null,
        priorityReason: null,
      },
    })

    return this.prisma.order.findUnique({

      where: { id: orderId },

      include: {

        interests: true,

        items: {

          include: {

            product: true,
          },
        },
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

    if (status.toLowerCase() === 'delivered') {

      throw new BadRequestException(
        'Usa confirmación de entrega para marcar como entregado',
      )
    }

    const where: any = { id }

    if (storeId) {
      where.storeId = storeId
    }

    const order = await this.prisma.order.findFirst({ where })

    if (!order) {
      throw new NotFoundException('Orden no encontrada')
    }

    return this.prisma.order.update({

      where: { id },

      data: {

        status,
      },
    })
  }

  /* #########################################################
     CONFIRM DELIVERY (delivery code verification)
   ######################################################### */

  async confirmDelivery(
    orderId: string,
    driverId: string,
    code: string,
    deliveredTo?: string,
  ) {

    const order =
      await this.prisma.order.findUnique({

        where: { id: orderId },
      })

    if (!order) {

      throw new NotFoundException()
    }

    await this.storeDriverAccess.ensureAccess(driverId, order.storeId)

    if (order.driverId !== driverId) {

      throw new BadRequestException(
        'No eres el repartidor asignado',
      )
    }

    if (!['picked_up', 'delivery_attempted'].includes(order.status)) {

      throw new BadRequestException(
        'El pedido no está en estado recogido o intento de entrega',
      )
    }

    /* -------------------------------------------------
        Delivery code cooldown check (5 failures in 15 min)
    ------------------------------------------------- */

    const failedAttempts = order.failedDeliveryCodeAttempts ?? 0
    const lastFailedAt = order.lastFailedDeliveryCodeAt

    if (
      failedAttempts >= 5
      && lastFailedAt
      && (Date.now() - lastFailedAt.getTime()) < 900000
    ) {
      throw new BadRequestException(
        'Demasiados intentos fallidos. Espera 15 minutos.',
      )
    }

    if (order.deliveryCode !== code) {

      await this.prisma.order.update({
        where: { id: orderId },
        data: {
          failedDeliveryCodeAttempts: (failedAttempts) + 1,
          lastFailedDeliveryCodeAt: new Date(),
        },
      })

      throw new BadRequestException(
        'Código incorrecto',
      )
    }

    const updated =
      await this.prisma.order.update({

        where: { id: orderId },

        data: {

          status: 'delivered',
          deliveryCodeVerified: true,
          deliveredAt: order.deliveredAt ?? new Date(),
          deliveredTo: deliveredTo ?? null,
          failedDeliveryCodeAttempts: 0,
      actualDeliveryMinutes:
        Math.round(
          (Date.now() - order.createdAt.getTime())
          / 60000
        ),
    },
  })

    await this.prisma.user.update({

      where: { id: driverId },

      data: {
        lastActiveAt: new Date(),
      },
    })

    this.audit.log({

      actorUserId: driverId,
      actorRole: 'DRIVER',
      action: 'delivery_confirmed',
      entityType: 'order',
      entityId: orderId,
      metadata: {
        storeId: order.storeId,
        actualMinutes:
          updated.actualDeliveryMinutes,
      },
    })

    await this.updateTelemetry(order.storeId, driverId, 'delivered')

    const { deliveryCode, ...result } = updated

    return result
  }

  /* #########################################################
     FULL UPDATE (with status validation)
   ######################################################### */

  async update(
    id: string,
    data: any,
    storeId?: string,
    actor?: RequestUser,
  ) {

    const where: any = { id }

    if (storeId) {
      where.storeId = storeId
    }

    if (data.status) {

      const order =
        await this.prisma.order.findUnique({

          where: { id },
        })

      if (!order) {

        throw new NotFoundException()
      }

      const current = order.status
      const next = data.status.toLowerCase()

      data.status = next

      /* -----------------------------------------------------
         Allowed transitions (driver-facing)
         Single source of truth — do NOT duplicate elsewhere.
      ----------------------------------------------------- */

      const allowed: Record<string, string[]> = {

        pending_driver: ['preparing', 'driver_assigned'],
        preparing: ['ready_for_pickup', 'cancelled_driver'],
        ready_for_pickup: ['driver_assigned', 'cancelled_driver'],
        driver_assigned: ['picked_up', 'cancelled_driver', 'delivery_attempted'],
        picked_up: ['cancelled_driver', 'delivery_attempted'],
        delivery_attempted: ['customer_unreachable', 'cancelled_driver', 'delivered'], // delivered requires confirmDelivery (code)
        customer_unreachable: ['cancelled_driver'],
        on_the_way: ['delivered', 'delivery_attempted', 'cancelled_driver'],
      }

      const validNext = allowed[current]

      if (validNext && !validNext.includes(next)) {

        throw new BadRequestException(

          `Cannot transition from ${current} to ${next}`,
        )
      }

      /* -----------------------------------------------------
         Auto-telemetry timestamps
      ----------------------------------------------------- */

      if (next === 'picked_up') {

        data.pickedUpAt =
          order.pickedUpAt ?? new Date()

        if (order.driverId) {

          await this.prisma.user.update({

            where: { id: order.driverId },

            data: {
              lastActiveAt: new Date(),
            },
          })

          this.audit.log({

            actorUserId: order.driverId,
            actorRole: 'DRIVER',
            action: 'order_picked_up',
            entityType: 'order',
            entityId: id,
            metadata: {
              storeId: order.storeId,
            },
          })
        }
      }

      if (next === 'cancelled_driver') {

        data.cancelledAt =
          order.cancelledAt ?? new Date()

        if (order.driverId) {

          await this.prisma.user.update({

            where: { id: order.driverId },

            data: {
              lastActiveAt: new Date(),
            },
          })
        }

        const cancelItems = await this.prisma.orderItem.findMany({
          where: { orderId: id },
          select: { productId: true, quantity: true }
        });

        for (const item of cancelItems) {
          await this.prisma.product.updateMany({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } }
          });
        }
      }

      await this.updateTelemetry(order.storeId, order.driverId, next, data.driverCancelReason)
    }

    return this.prisma.order.update({

      where,

      data,
    })
  }

  /* #########################################################
     CANCEL DRIVER ASSIGNMENT
   ######################################################### */

  async cancelDriverAssignment(
    id: string,
    data: { driverId: string; reason: string; notes?: string },
    driver?: RequestUser,
  ) {

    /* -------------------------------------------------------
       Fetch current order + driver before clearing
    ------------------------------------------------------- */

    const order =
      await this.prisma.order.findUnique({

        where: { id },
      })

    if (!order) {
      throw new Error('Order not found')
    }

    if (data.driverId) {
      await this.storeDriverAccess.ensureAccess(data.driverId, order.storeId)
    }

    await this.prisma.order.update({

      where: { id },

      data: {

        status: 'pending_driver',

        driverId: null,
        driverName: null,
        driverVehicle: null,

        driverCancelReason:
          data.reason,

        driverCancelNotes:
          data.notes
          ?? order?.driverCancelNotes
          ?? null,

        driverCancelledAt:
          new Date(),

        cancelledAt:
          order?.cancelledAt ?? new Date(),
      },
    })

    /* -------------------------------------------------------
        Restore stock
    ------------------------------------------------------- */

    const orderItems = await this.prisma.orderItem.findMany({
      where: { orderId: order.id },
      select: { productId: true, quantity: true }
    });

    for (const item of orderItems) {
      await this.prisma.product.updateMany({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } }
      });
    }

    /* -------------------------------------------------------
        Update driver telemetry + audit
    ------------------------------------------------------- */

    const driverId = data.driverId

    if (driverId) {

      const cancelDriver =
        await this.prisma.user.findUnique({

          where: { id: driverId },
          select: {
            recentClaimCancelCount: true,
            claimCancelWindowStart: true,
            totalCancellations: true,
          },
        })

      const now = Date.now()
      const ccCount = cancelDriver?.recentClaimCancelCount ?? 0
      const ccWindowStart = cancelDriver?.claimCancelWindowStart

      const driverData: any = {
        lastActiveAt: new Date(),
        lastDriverCancelAt: new Date(),
        recentClaimCancelCount:
          ccWindowStart && (now - ccWindowStart.getTime()) < 900000
            ? ccCount + 1
            : 1,
        claimCancelWindowStart:
          ccWindowStart && (now - ccWindowStart.getTime()) < 900000
            ? ccWindowStart
            : new Date(),
        totalCancellations: { increment: 1 },
      }

      const totalCancellations = (cancelDriver as any).totalCancellations ?? 0

      if (totalCancellations + 1 >= 20) {
        driverData.isAvailable = false
        driverData.pauseReason = 'cancellation_lock'
      }

      await this.prisma.user.update({
        where: { id: driverId },
        data: driverData,
      })
    }

    this.audit.log({

      actorUserId:
        driver?.id ?? driverId,

      actorRole:
        driver?.role ?? 'DRIVER',

      action: 'driver_cancelled',

      entityType: 'order',

      entityId: id,

      metadata: {

        reason: data.reason,
        notes: data.notes ?? null,
        storeId: order?.storeId,
      },
    })

    if (data.reason === 'unsafe_area' || data.reason === 'wrong_address') {
      await this.updateTelemetry(order?.storeId, data.driverId, 'incident', data.reason)
    }

    /* -------------------------------------------------------
        Compensation boost on overweight cancellation
    ------------------------------------------------------- */

    const maxKg =
      driver?.maxWeightKg ?? 999

    const isOverweight =
      (order?.deliveryWeightKg ?? 0)
      > maxKg

    const isOverweightReason =
      data.reason === 'overweight'

    if (isOverweight || isOverweightReason) {

      const boostUntil =
        new Date(
          Date.now()
          + 30 * 60 * 1000
        )

      const existing =
        await this.prisma.orderInterest
          .findFirst({

            where: {
              orderId: id,
              driverId: data.driverId,
            },
          })

      if (existing) {

        await this.prisma.orderInterest
          .update({

            where: { id: existing.id },

            data: {

              priorityBoostUntil:
                boostUntil,

              priorityReason:
                'overweight_compensation',
            },
          })
      } else if (driver) {

        await this.prisma.orderInterest
          .create({

            data: {

              orderId: id,
              driverId: driver.id,
              driverName: driver.name,
              driverVehicle: driver.vehicle ?? '',
              priorityBoostUntil:
                boostUntil,
              priorityReason:
                'overweight_compensation',
            },
          })
      }
    }

    return this.prisma.order.findUnique({

      where: { id },

      include: {

        interests: true,

        items: {

          include: {

            product: true,
          },
        },
      },
    })
  }

  /* #########################################################
     STORE CANCEL
   ######################################################### */

  async storeCancel(
    id: string,
    data: { reason: string; notes?: string },
    storeId?: string,
    actor?: RequestUser,
  ) {

    const where: any = { id }

    if (storeId) {
      where.storeId = storeId
    }

    const order =
      await this.prisma.order.findFirst({ where })

    if (!order) {
      throw new NotFoundException('Orden no encontrada')
    }

    /* -------------------------------------------------------
       Validate cancellable status
    ------------------------------------------------------- */

    const cancellable = [
      'pending_driver',
      'preparing',
      'ready_for_pickup',
      'driver_assigned',
    ]

    if (!cancellable.includes(order.status)) {
      throw new BadRequestException(
        `No se puede cancelar pedido en estado ${order.status}`,
      )
    }

    /* -------------------------------------------------------
       Prevent double stock restoration
    ------------------------------------------------------- */

    const alreadyCancelled =
      order.cancelledAt != null
      || order.status === 'CANCELLED'

    /* -------------------------------------------------------
       Clean up interests / boosts
    ------------------------------------------------------- */

    await this.prisma.orderInterest.deleteMany({
      where: { orderId: id },
    })

    /* -------------------------------------------------------
       Restore stock (only if not already restored)
    ------------------------------------------------------- */

    if (!alreadyCancelled) {

      const orderItems =
        await this.prisma.orderItem.findMany({
          where: { orderId: id },
          select: { productId: true, quantity: true },
        })

      for (const item of orderItems) {
        await this.prisma.product.updateMany({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        })
      }
    }

    /* -------------------------------------------------------
       Update order
    ------------------------------------------------------- */

    await this.prisma.order.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancelledAt: order.cancelledAt ?? new Date(),
        driverId: null,
        driverName: null,
        driverVehicle: null,
        driverCancelReason: data.reason,
        driverCancelNotes: data.notes ?? null,
      },
    })

    /* -------------------------------------------------------
       Audit log
    ------------------------------------------------------- */

    this.audit.log({
      actorUserId: actor?.id,
      actorRole: actor?.role,
      action: 'store_cancelled',
      entityType: 'order',
      entityId: id,
      metadata: {
        reason: data.reason,
        notes: data.notes ?? null,
        storeId: order.storeId,
      },
    })

    return this.prisma.order.findUnique({
      where: { id },
      include: {
        interests: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    })
  }

  /* #########################################################
     DRIVER HISTORY
   ######################################################### */

  async getDriverHistory(
    driverId: string,
  ) {

    const orders =
      await this.prisma.order.findMany({

        where: { driverId },

        include: {

          items: {

            include: {

              product: true,
            },
          },
        },

        orderBy: {

          createdAt: 'desc',
        },
      })

    const delivered =
      orders.filter(
        o => o.status === 'delivered'
      )

    const cancelled =
      orders.filter(
        o =>
          o.status === 'cancelled_driver'
          || o.status === 'CANCELLED'
      )

    const feeTotal =
      delivered.reduce(

        (sum, o) =>
          sum + (o.deliveryFeeTotal ?? 0),
        0,
      )

    return {
      orders,
      delivered: delivered.length,
      cancelled: cancelled.length,
      feeTotal,
    }
  }

  /* #########################################################
     HAS ACTIVE BOOST
   ######################################################### */

  async hasActiveBoost(
    driverId: string,
  ): Promise<boolean> {

    const count =
      await this.prisma.orderInterest.count({

        where: {
          driverId,
          priorityBoostUntil:
            { gt: new Date() },
        },
      })

    return count > 0
  }

  /* #########################################################
     STORE METRICS
   ######################################################### */

  async getStoreMetrics(
    storeId?: string,
  ) {

    const where: any = {}

    if (storeId) {
      where.storeId = storeId
    }

    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    const todayEnd = new Date()
    todayEnd.setHours(23, 59, 59, 999)

    const [allOrders, todayOrders, storeConfig] = await Promise.all([

      this.prisma.order.findMany({

        where,
      }),

      this.prisma.order.findMany({

        where: {
          ...where,
          createdAt: {
            gte: todayStart,
            lte: todayEnd,
          },
        },
      }),

      storeId
        ? this.prisma.storeConfig.findUnique({ where: { storeId } })
        : Promise.resolve(null),
    ])

    const deliveredOrders =
      allOrders.filter(
        o => o.status === 'delivered',
      )

    const cancelledOrders =
      allOrders.filter(
        o =>
          o.status === 'CANCELLED'
          || o.status === 'cancelled_driver',
      )

    const claimMinutes =
      deliveredOrders
        .filter(o => o.claimedAt)
        .map(
          o =>
            (o.claimedAt!.getTime()
              - o.createdAt.getTime())
            / 60000,
        )

    const deliveryMinutes =
      deliveredOrders
        .filter(o => o.claimedAt && o.deliveredAt)
        .map(
          o =>
            (o.deliveredAt!.getTime()
              - o.claimedAt!.getTime())
            / 60000,
        )

    const activeOrders =
      allOrders.filter(
        o =>
          o.status !== 'delivered'
          && o.status !== 'cancelled_driver'
          && o.status !== 'CANCELLED',
      )

    const driverIds =
      new Set(
        allOrders
          .map(o => o.driverId)
          .filter(Boolean),
      )

    return {

      today: {

        total: todayOrders.length,

        delivered:
          todayOrders.filter(
            o => o.status === 'delivered',
          ).length,

        cancelled:
          todayOrders.filter(
            o =>
              o.status === 'CANCELLED'
              || o.status === 'cancelled_driver',
          ).length,

        pending:
          todayOrders.filter(
            o =>
              o.status === 'pending_driver'
              || o.status === 'preparing'
              || o.status === 'ready_for_pickup'
              || o.status === 'driver_assigned',
          ).length,
      },

      activeOrders: activeOrders.length,

      maxActiveDeliveries: storeConfig?.maxActiveDeliveries ?? null,

      deliveryFeesTotal:
        allOrders.reduce(
          (s, o) =>
            s + (o.deliveryFeeTotal ?? 0),
          0,
        ),

      revenueTotal:
        allOrders.reduce(
          (s, o) =>
            s + o.total,
          0,
        ),

      ordersCount:
        allOrders.length,

      avgDeliveryMinutes:
        deliveryMinutes.length
          ? Number(
              (
                deliveryMinutes.reduce(
                  (a, b) => a + b,
                  0,
                )
                / deliveryMinutes.length
              ).toFixed(1),
            )
          : null,

      avgClaimMinutes:
        claimMinutes.length
          ? Number(
              (
                claimMinutes.reduce(
                  (a, b) => a + b,
                  0,
                )
                / claimMinutes.length
              ).toFixed(1),
            )
          : null,

      cancellationRate:
        allOrders.length
          ? Number(
              (
                cancelledOrders.length
                / allOrders.length
                * 100
              ).toFixed(1),
            )
          : null,

      activeDrivers:
        driverIds.size,
    }
  }

  /* #########################################################
     STORE DRIVERS
   ######################################################### */

  async getStoreDrivers(
    storeId?: string,
  ) {

    const orderWhere: any = {
      driverId: { not: null },
    }

    if (storeId) {
      orderWhere.storeId = storeId
    }

    const orders =
      await this.prisma.order.findMany({

        where: orderWhere,

        select: {
          driverId: true,
        },

        distinct: ['driverId'],
      })

    const driverIds =
      orders
        .map(o => o.driverId)
        .filter(Boolean) as string[]

    if (driverIds.length === 0) {
      return []
    }

    const [users, groupBy] = await Promise.all([

      this.prisma.user.findMany({

        where: {
          id: { in: driverIds },
          role: 'DRIVER',
        },

        select: {
          id: true,
          name: true,
          vehicle: true,
          isAvailable: true,
          maxWeightKg: true,
        },
      }),

      this.prisma.order.groupBy({

        by: ['driverId'],

        where: {
          driverId: { in: driverIds },
        },

        _count: true,
      }),
    ])

    const countMap = new Map(
      groupBy.map(g => [g.driverId, g._count]),
    )

    return users.map(user => ({

      id: user.id,
      name: user.name,
      vehicle: user.vehicle,
      isAvailable: user.isAvailable,
      maxWeightKg: user.maxWeightKg,

      totalOrders:
        countMap.get(user.id) ?? 0,
    }))
  }

  /* #########################################################
     DRIVER METRICS
   ######################################################### */

  async getDriverMetrics(
    driverId: string,
  ) {

    const orders =
      await this.prisma.order.findMany({

        where: { driverId },
      })

    const completed =
      orders.filter(
        o => o.status === 'delivered',
      )

    const cancelled =
      orders.filter(
        o =>
          o.status === 'cancelled_driver'
          || o.status === 'CANCELLED',
      )

    const claimTimes =
      completed
        .filter(o => o.claimedAt)
        .map(
          o =>
            (o.claimedAt!.getTime()
              - o.createdAt.getTime())
            / 60000,
        )

    const deliveryTimes =
      completed
        .filter(o => o.claimedAt && o.deliveredAt)
        .map(
          o =>
            (o.deliveredAt!.getTime()
              - o.claimedAt!.getTime())
            / 60000,
        )

    const avgClaimMinutes =
      claimTimes.length
        ? Number(
            (
              claimTimes.reduce(
                (a, b) => a + b,
                0,
              )
              / claimTimes.length
            ).toFixed(1),
          )
        : null

    const avgDeliveryMinutes =
      deliveryTimes.length
        ? Number(
            (
              deliveryTimes.reduce(
                (a, b) => a + b,
                0,
              )
              / deliveryTimes.length
            ).toFixed(1),
          )
        : null

    const overweightCancels =
      orders.filter(
        o =>
          o.driverCancelReason === 'overweight',
      ).length

    const activeOrders =
      orders.filter(
        o =>
          o.status !== 'delivered'
          && o.status !== 'cancelled_driver'
          && o.status !== 'CANCELLED',
      ).length

    /*
      NOTE: completionRate intentionally simplified.
      Does not distinguish driver fault, client fault,
      store fault, overweight, timeout, or fraud.
      Phase 7 telemetry-first — no fault attribution yet.
    */

    const completionRate =
      orders.length
        ? Number(
            (
              completed.length
              / orders.length
              * 100
            ).toFixed(1),
          )
        : null

    return {

      totalCompleted:
        completed.length,

      totalCancelled:
        cancelled.length,

      avgClaimMinutes,
      avgDeliveryMinutes,
      overweightCancels,
      activeOrders,
      completionRate,
    }
  }

  /* #########################################################
     STALE ORDER DETECTION
   ######################################################### */

  async getStaleOrders() {

    const now = Date.now()

    const FIFTEEN_MIN = 15 * 60 * 1000
    const TWENTY_MIN = 20 * 60 * 1000
    const NINETY_MIN = 90 * 60 * 1000
    const TWENTY_MIN_ATTEMPT = 20 * 60 * 1000

    const raw =
      await this.prisma.order.findMany({

        where: {
          status: {
            in: [
              'pending_driver',
              'preparing',
              'ready_for_pickup',
              'driver_assigned',
              'picked_up',
              'delivery_attempted',
              'customer_unreachable',
            ],
          },
        },

select: {
        id: true,
        customer: true,
        address: true,
        status: true,
        driverName: true,
        driverVehicle: true,

        deliveryLatitude: true,
        deliveryLongitude: true,

        driverLatitude: true,
        driverLongitude: true,
        lastDriverLocationAt: true,

        deliveryCode: true,

        pickedUpAt: true,
        deliveredAt: true,
        trackingToken: true,
        createdAt: true,
        storeId: true,
        driverId: true,
      },
      })

    const stale: Array<{

      orderId: string
      status: string
      ageMinutes: number
      severity: 'warning' | 'severe'
      storeId: string | null
      driverId: string | null
      driverName: string | null
    }> = []

    for (const order of raw) {

      const ageMs = now - order.createdAt.getTime()
      const ageMinutes = Math.round(ageMs / 60000)

      let isStale = false
      let severity: 'warning' | 'severe' = 'warning'

      if (
        order.status === 'pending_driver'
        && ageMs > FIFTEEN_MIN
      ) {

        isStale = true
        severity = ageMs > TWENTY_MIN
          ? 'severe'
          : 'warning'
      }

      if (
        order.status === 'preparing'
        && ageMs > TWENTY_MIN
      ) {

        isStale = true
        severity = ageMs > 30 * 60 * 1000
          ? 'severe'
          : 'warning'
      }

      if (
        order.status === 'ready_for_pickup'
        && ageMs > FIFTEEN_MIN
      ) {

        isStale = true
        severity = ageMs > TWENTY_MIN
          ? 'severe'
          : 'warning'
      }

      if (
        order.status === 'driver_assigned'
        && ageMs > TWENTY_MIN
      ) {

        isStale = true
        severity = ageMs > 30 * 60 * 1000
          ? 'severe'
          : 'warning'
      }

      if (
        order.status === 'picked_up'
        && ageMs > NINETY_MIN
      ) {

        isStale = true
        severity = ageMs > 120 * 60 * 1000
          ? 'severe'
          : 'warning'
      }

      if (
        order.status === 'delivery_attempted'
        && ageMs > TWENTY_MIN_ATTEMPT
      ) {

        isStale = true
        severity = ageMs > 30 * 60 * 1000
          ? 'severe'
          : 'warning'
      }

      if (
        order.status === 'customer_unreachable'
        && ageMs > TWENTY_MIN_ATTEMPT
      ) {

        isStale = true
        severity = ageMs > 30 * 60 * 1000
          ? 'severe'
          : 'warning'
      }

      if (isStale) {

        stale.push({

          orderId: order.id,
          status: order.status,
          ageMinutes,
          severity,
          storeId: order.storeId,
          driverId: order.driverId,
          driverName: order.driverName,
        })
      }
    }

    stale.sort(
      (a, b) =>
        b.ageMinutes - a.ageMinutes,
    )

    return stale
  }

  /* #########################################################
     PUBLIC TRACKING
   ######################################################### */

  async getTracking(token: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        trackingToken: token,
        trackingEnabled: true,
      },
      select: {
        id: true,
        customer: true,
        address: true,
        status: true,
        driverName: true,
        driverVehicle: true,
        deliveryLatitude: true,
        deliveryLongitude: true,
        deliveryCode: true,
        createdAt: true,
        pickedUpAt: true,
        deliveredAt: true,
      },
    })

    if (!order) {
     throw new NotFoundException('Tracking no encontrado');
    }

    return order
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

  /* #########################################################
     DRIVER RISK SIGNALS
   ######################################################### */

  async getDriverRiskSignals(driverId: string) {

    const user =
      await this.prisma.user.findUnique({

        where: { id: driverId },
        select: {
          lastAvailabilityToggleAt: true,
          availabilityToggleCount: true,
          lastClaimAt: true,
          lastDriverCancelAt: true,
          recentClaimCancelCount: true,
          claimCancelWindowStart: true,
        },
      })

    const recentCancels =
      await this.prisma.order.count({

        where: {
          driverId,
          driverCancelledAt: {
            gte: new Date(
              Date.now() - 86400000,
            ),
          },
        },
      })

    const recentDeliveries =
      await this.prisma.order.count({

        where: {
          driverId,
          deliveredAt: {
            gte: new Date(
              Date.now() - 86400000,
            ),
          },
        },
      })

    const recentIncidences =
      await this.prisma.order.count({

        where: {
          driverId,
          driverCancelReason: {
            in: [
              'customer_unreachable',
              'unsafe_area',
              'wrong_address',
            ],
          },
          driverCancelledAt: {
            gte: new Date(
              Date.now() - 86400000,
            ),
          },
        },
      })

    const recentFailedCodes =
      await this.prisma.order.count({

        where: {
          driverId,
          failedDeliveryCodeAttempts: { gte: 1 },
          lastFailedDeliveryCodeAt: {
            gte: new Date(
              Date.now() - 86400000,
            ),
          },
        },
      })

    const toggleCount = user?.availabilityToggleCount ?? 0
    const claimCancelCount = user?.recentClaimCancelCount ?? 0
    const windowStart = user?.claimCancelWindowStart

    const isOnClaimCooldown =
      claimCancelCount >= 3
      && windowStart
      && (Date.now() - windowStart.getTime()) < 900000

    const isToggleFrequent =
      toggleCount >= 5
      && user?.lastAvailabilityToggleAt
      && (Date.now() - user.lastAvailabilityToggleAt.getTime()) < 600000

    return {
      driverId,
      availabilityToggles24h: toggleCount,
      isToggleFrequent,
      recentClaimCancelCount: claimCancelCount,
      isOnClaimCooldown,
      recentCancels24h: recentCancels,
      recentDeliveries24h: recentDeliveries,
      recentIncidences24h: recentIncidences,
      recentFailedDeliveryCodes24h: recentFailedCodes,
    }
  }

  /* #########################################################
     TRUST TELEMETRY — per-store-driver relationship
   ######################################################### */

  private async updateTelemetry(
    storeId: string | null | undefined,
    driverId: string | null | undefined,
    signal: string,
    cancelReason?: string,
  ) {
    if (!storeId || !driverId) return

    const inc: any = {}
    const now = new Date()

    if (signal === 'delivered') {
      inc.completedOrders = 1
    } else if (signal === 'cancelled_driver') {
      inc.cancelledOrders = 1
      if (cancelReason === 'unsafe_area' || cancelReason === 'wrong_address') {
        inc.incidentCount = 1
      }
    } else if (signal === 'customer_unreachable') {
      inc.incidentCount = 1
    } else if (signal === 'incident') {
      inc.incidentCount = 1
    }

    if (Object.keys(inc).length === 0) return

    try {
      await this.prisma.storeDriverAccess.updateMany({
        where: { storeId, driverId },
        data: { ...inc, lastActivityAt: now },
      })
    } catch {
      // telemetry is best-effort; don't block the order transition
    }
  }
}
