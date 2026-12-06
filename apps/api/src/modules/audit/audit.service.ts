import { Injectable } from '@nestjs/common'
import { Prisma, PrismaService } from '@common/prisma'
import type { AuditEventInput } from './audit.types'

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
}
