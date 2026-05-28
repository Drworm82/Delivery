import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TicketStatus } from '@prisma/client';

@Injectable()
export class TicketsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, storeId: string, dto: {
    subject: string;
    description: string;
    category: string;
  }) {
    return this.prisma.ticket.create({
      data: {
        subject: dto.subject,
        description: dto.description,
        category: dto.category as any,
        userId,
        storeId,
      },
      include: { user: { select: { name: true, email: true } } },
    });
  }

  async findAll(userRole: string, storeId?: string) {
    const where = userRole === 'SUPER_ADMIN' ? {} : { storeId };
    return this.prisma.ticket.findMany({
      where,
      include: {
        user: { select: { name: true, email: true } },
        notes: {
          include: { author: { select: { name: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, userRole?: string, storeId?: string) {
    const where: any = { id }
    if (userRole !== 'SUPER_ADMIN' && storeId) {
      where.storeId = storeId
    }
    const ticket = await this.prisma.ticket.findFirst({
      where,
      include: {
        user: { select: { name: true, email: true } },
        notes: {
          include: { author: { select: { name: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!ticket) throw new NotFoundException('Ticket no encontrado');
    return ticket;
  }

  async updateStatus(id: string, status: TicketStatus) {
    return this.prisma.ticket.update({ where: { id }, data: { status } });
  }

  async addNote(ticketId: string, authorId: string, content: string) {
    return this.prisma.ticketNote.create({
      data: { ticketId, authorId, content },
      include: { author: { select: { name: true, role: true } } },
    });
  }

  async getStats() {
    const [open, in_progress, resolved] = await Promise.all([
      this.prisma.ticket.count({ where: { status: 'OPEN' } }),
      this.prisma.ticket.count({ where: { status: 'IN_PROGRESS' } }),
      this.prisma.ticket.count({ where: { status: 'RESOLVED' } }),
    ]);
    return { open, in_progress, resolved, total: open + in_progress + resolved };
  }
}
