import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

const STATUS_MAP: Record<string, string> = {
  pending_driver: 'Buscando repartidor',
  preparing: 'Preparando pedido',
  ready_for_pickup: 'Pedido listo',
  driver_assigned: 'Repartidor asignado',
  picked_up: 'En camino',
  delivery_attempted: 'Intento de entrega',
  customer_unreachable: 'Intentando contactarte',
  delivered: 'Entregado',
  cancelled_driver: 'Cancelado',
  CANCELLED: 'Cancelado',
}

const ETA_MAP: Record<string, string | null> = {
  pending_driver: '5–15 min',
  preparing: '15–25 min',
  ready_for_pickup: '10–20 min',
  driver_assigned: '15–25 min',
  picked_up: '5–15 min',
  delivery_attempted: '10–20 min',
  customer_unreachable: null,
  delivered: null,
  cancelled_driver: null,
  CANCELLED: null,
}

@Injectable()
export class TrackingService {
  constructor(private readonly prisma: PrismaService) {}

  async getTrackingData(token: string) {
    if (!token) {
      throw new NotFoundException('Token no proporcionado')
    }

    const order = await this.prisma.order.findUnique({
      where: { trackingToken: token, trackingEnabled: true },
      include: { items: { include: { product: true } } },
    })

    if (!order) {
      throw new NotFoundException('Enlace de seguimiento no válido')
    }

    const customerStatus = STATUS_MAP[order.status] || order.status
    const eta = ETA_MAP[order.status] || null
    const firstName = order.customer ? order.customer.split(' ')[0] : undefined

    return {
      customerStatus,
      eta: eta ? `Tiempo estimado: ${eta}` : null,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt || order.createdAt,
      paymentMethod: order.paymentMethod,
      items: order.items.map((i) => ({
        name: i.product.name,
        quantity: i.quantity,
      })),
      customer: firstName,
      deliveredAt: order.deliveredAt,
      deliveryCodeVerified: order.deliveryCodeVerified,
      deliveredTo: order.deliveredTo,
      status: order.status,
    }
  }
}
