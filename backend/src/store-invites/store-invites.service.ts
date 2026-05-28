import { Injectable, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { randomBytes } from 'crypto'

@Injectable()
export class StoreInvitesService {
  constructor(private prisma: PrismaService) {}

  async createInvite(userId: string, role: string, storeId: string) {
    const token = randomBytes(24).toString('hex')
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 días

    return this.prisma.storeInvite.create({
      data: {
        token,
        expiresAt,
        createdByUserId: userId,
        createdByRole: role,
        referrerStoreId: storeId,
      },
    })
  }

  async validateToken(token: string) {
    const invite = await this.prisma.storeInvite.findUnique({
      where: { token },
    })

    if (!invite) throw new BadRequestException('Invite inválido')
    if (invite.usedAt) throw new BadRequestException('Invite ya usado')
    if (invite.expiresAt < new Date()) throw new BadRequestException('Invite expirado')

    return invite
  }

  async markUsed(token: string) {
    return this.prisma.storeInvite.update({
      where: { token },
      data: { usedAt: new Date() },
    })
  }
}
