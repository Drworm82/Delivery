import { Injectable } from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class AuditService {

  constructor(
    private prisma: PrismaService,
  ) {}

  /*
    Lightweight fire-and-forget audit log.
    metadata must stay small — ids, status transitions,
    reason strings, service names, timestamps only.
    NO full payloads, huge objects, tokens, or log dumps.
  */

  async log(data: {

    actorUserId?: string
    actorRole?: string
    action: string
    entityType?: string
    entityId?: string
    metadata?: Record<string, any>
  }) {

    await this.prisma.auditLog.create({

      data: {

        actorUserId:
          data.actorUserId ?? null,

        actorRole:
          data.actorRole ?? null,

        action:
          data.action,

        entityType:
          data.entityType ?? null,

        entityId:
          data.entityId ?? null,

        metadata:
          data.metadata ?? undefined,
      },
    })
  }
}
