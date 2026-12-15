import { Injectable } from '@nestjs/common'
import type { AuditEventsQuery } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import {
  auditEventCountQuery,
  auditEventIdsQuery,
  toAuditConditions,
} from './audit.sql'
import { AUDIT_EVENT_SELECT } from './audit.constants'
import type {
  AuditEventCountRow,
  AuditEventIdRow,
  AuditEventInput,
  AuditEventPage,
  AuditEventRow,
  AuditScope,
} from './audit.types'

@Injectable()
export class AuditEventsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(event: AuditEventInput): Promise<void> {
    const { type, actorId, targetId, workspaceId, reason, details } = event

    await this.prisma.db.auditEvent.create({
      data: {
        type,
        actorId,
        targetId: targetId ?? null,
        workspaceId: workspaceId ?? null,
        reason: reason ?? null,
        ...(details && { details }),
      },
    })
  }

  async findPageOfIds(
    scope: AuditScope,
    query: AuditEventsQuery,
    textAccountIds: string[],
  ): Promise<AuditEventPage> {
    const { page, pageSize } = query

    const conditions = toAuditConditions(scope, query, textAccountIds)

    const [idRows, countRows] = await Promise.all([
      this.prisma.db.$queryRaw<AuditEventIdRow[]>(
        auditEventIdsQuery(conditions, page, pageSize),
      ),
      this.prisma.db.$queryRaw<AuditEventCountRow[]>(
        auditEventCountQuery(conditions),
      ),
    ])

    return {
      ids: idRows.map(({ id }) => id),
      total: countRows[0]?.total ?? 0,
    }
  }

  findByIds(scope: AuditScope, ids: string[]): Promise<AuditEventRow[]> {
    return this.prisma.db.auditEvent.findMany({
      where: { ...scope, id: { in: ids } },
      select: AUDIT_EVENT_SELECT,
    })
  }
}
