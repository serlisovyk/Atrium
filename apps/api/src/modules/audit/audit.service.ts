import { Injectable } from '@nestjs/common'
import { Prisma, PrismaService } from '@common/prisma'
import { AUDIT_EVENT_SELECT } from './audit.constants'
import type { AuditEventInput, AuditEventPage } from './audit.types'

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(
    { type, actorId, targetId, reason }: AuditEventInput,
    client: Pick<Prisma.TransactionClient, 'auditEvent'> = this.prisma,
  ): Promise<void> {
    await client.auditEvent.create({
      data: { type, actorId, targetId, reason: reason ?? null },
    })
  }

  async findAccountPage(page: number, pageSize: number): Promise<AuditEventPage> {
    const where = { workspaceId: null } satisfies Prisma.AuditEventWhereInput

    const [rows, total] = await Promise.all([
      this.prisma.auditEvent.findMany({
        where,
        select: AUDIT_EVENT_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.auditEvent.count({ where }),
    ])

    return { rows, total }
  }
}
