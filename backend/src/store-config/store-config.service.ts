import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { UpdateStoreConfigDto } from './dto/update-store-config.dto'

@Injectable()
export class StoreConfigService {
  constructor(private readonly prisma: PrismaService) {}

  async getConfig(storeId: string) {
    return this.prisma.storeConfig.findUnique({ where: { storeId } })
  }

  async upsertConfig(storeId: string, dto: UpdateStoreConfigDto) {
    return this.prisma.storeConfig.upsert({
      where: { storeId },
      update: dto,
      create: { storeId, ...dto },
    })
  }

  async getStoreLocation(storeId: string): Promise<{ latitude: number; longitude: number } | null> {
    const config = await this.prisma.storeConfig.findUnique({
      where: { storeId },
      select: { latitude: true, longitude: true },
    })
    if (config?.latitude != null && config?.longitude != null) {
      return { latitude: config.latitude, longitude: config.longitude }
    }
    return null
  }

  async getFeeParams(storeId: string): Promise<{ base: number; perKm: number; perKg: number }> {
    const config = await this.prisma.storeConfig.findUnique({
      where: { storeId },
      select: { baseDeliveryFee: true, feePerKm: true, feePerKg: true },
    })
    return {
      base: config?.baseDeliveryFee ?? 20,
      perKm: config?.feePerKm ?? 5,
      perKg: config?.feePerKg ?? 3,
    }
  }

  async getCapacity(storeId: string): Promise<{ maxActiveDeliveries: number | null }> {
    const config = await this.prisma.storeConfig.findUnique({
      where: { storeId },
      select: { maxActiveDeliveries: true },
    })
    return { maxActiveDeliveries: config?.maxActiveDeliveries ?? null }
  }
}
