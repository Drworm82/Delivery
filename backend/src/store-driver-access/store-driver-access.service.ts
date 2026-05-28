import { Injectable, ForbiddenException, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class StoreDriverAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async lookupDriver(email?: string, phone?: string) {
    const where: any = { role: 'DRIVER' }
    if (email) where.email = email
    else if (phone) where.phone = phone
    else throw new NotFoundException('Debes proporcionar email o teléfono')

    const driver = await this.prisma.user.findFirst({ where })
    if (!driver) throw new NotFoundException('Repartidor no encontrado')

    return { id: driver.id, name: driver.name, email: driver.email, phone: driver.phone, vehicle: driver.vehicle }
  }

  async approve(driverId: string, storeId: string, approvedByUserId: string) {
    const driver = await this.prisma.user.findUnique({ where: { id: driverId } })
    if (!driver || driver.role !== 'DRIVER') throw new NotFoundException('Repartidor no encontrado')

    const existing = await this.prisma.storeDriverAccess.findUnique({
      where: { storeId_driverId: { storeId, driverId } },
    })

    if (existing?.status === 'blocked') {
      throw new ForbiddenException('Este repartidor está bloqueado para esta tienda')
    }

    const access = await this.prisma.storeDriverAccess.upsert({
      where: { storeId_driverId: { storeId, driverId } },
      update: {
        status: 'approved',
        approvedAt: new Date(),
        approvedByUserId,
        blockedAt: null,
        revokedAt: null,
      },
      create: {
        storeId,
        driverId,
        status: 'approved',
        approvedAt: new Date(),
        approvedByUserId,
      },
    })

    return access
  }

  async revoke(driverId: string, storeId: string) {
    const existing = await this.prisma.storeDriverAccess.findUnique({
      where: { storeId_driverId: { storeId, driverId } },
    })
    if (!existing) throw new NotFoundException('Relación no encontrada')

    return this.prisma.storeDriverAccess.update({
      where: { storeId_driverId: { storeId, driverId } },
      data: { status: 'revoked', revokedAt: new Date() },
    })
  }

  async block(driverId: string, storeId: string) {
    const existing = await this.prisma.storeDriverAccess.findUnique({
      where: { storeId_driverId: { storeId, driverId } },
    })
    if (!existing) throw new NotFoundException('Relación no encontrada')

    return this.prisma.storeDriverAccess.update({
      where: { storeId_driverId: { storeId, driverId } },
      data: { status: 'blocked', blockedAt: new Date() },
    })
  }

  async getStoreAccess(storeId: string) {
    const records = await this.prisma.storeDriverAccess.findMany({
      where: { storeId },
      orderBy: { createdAt: 'desc' },
    })

    const driverIds = [...new Set(records.map(r => r.driverId))]
    const drivers = await this.prisma.user.findMany({
      where: { id: { in: driverIds } },
      select: { id: true, name: true, email: true, phone: true, vehicle: true },
    })
    const driverMap = Object.fromEntries(drivers.map(d => [d.id, d]))

    return records.map(r => ({ ...r, driver: driverMap[r.driverId] || null }))
  }

  async getMyAccess(driverId: string) {
    return this.prisma.storeDriverAccess.findMany({
      where: { driverId },
      orderBy: { createdAt: 'desc' },
    })
  }

  async getApprovedStoreIds(driverId: string): Promise<string[]> {
    const records = await this.prisma.storeDriverAccess.findMany({
      where: { driverId, status: 'approved' },
      select: { storeId: true },
    })
    return records.map(r => r.storeId)
  }

  async ensureAccess(driverId: string, storeId: string | null | undefined): Promise<void> {
    if (!storeId) return
    const access = await this.prisma.storeDriverAccess.findUnique({
      where: { storeId_driverId: { storeId, driverId } },
    })
    if (!access || access.status !== 'approved') {
      throw new ForbiddenException('No tienes acceso a pedidos de esta tienda')
    }
  }

  async getTrustSignals(driverId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: driverId } })
    if (!user) throw new NotFoundException('Repartidor no encontrado')

    const accessRecords = await this.prisma.storeDriverAccess.findMany({
      where: { driverId },
    })

    const approved = accessRecords.filter(r => r.status === 'approved')
    const recentIncidents = accessRecords.reduce((sum, r) => sum + r.incidentCount, 0)

    const storesPreviouslyWorkedWith = accessRecords.map(r => ({
      status: r.status,
      completedOrders: r.completedOrders,
      cancelledOrders: r.cancelledOrders,
      incidentCount: r.incidentCount,
      lastActivityAt: r.lastActivityAt,
    }))

    return {
      accountAge: Math.round((Date.now() - user.createdAt.getTime()) / 86400000),
      activeStoresCount: approved.length,
      completedOrdersCount: accessRecords.reduce((s, r) => s + r.completedOrders, 0),
      cancelledOrdersCount: accessRecords.reduce((s, r) => s + r.cancelledOrders, 0),
      recentIncidentCount: recentIncidents,
      storesPreviouslyWorkedWith,
      lastActivityAt: user.lastActiveAt,
    }
  }
}
