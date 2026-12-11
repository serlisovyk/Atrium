import { Injectable } from '@nestjs/common'
import type { AuditEventsQuery, AuditEventsResponse } from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { Prisma, PrismaService, type DbClient } from '@common/prisma'
import { toAuditEvent } from './audit.utils'
import { AUDIT_EVENT_SELECT } from './audit.constants'
import type { AuditEventInput } from './audit.types'

@Injectable()
export class AuditService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  async record(
    event: AuditEventInput,
    client: DbClient<'auditEvent'> = this.prisma,
  ): Promise<void> {
    const { type, actorId, targetId, workspaceId, reason, details } = event

    await client.auditEvent.create({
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

  listAccountEvents(query: AuditEventsQuery): Promise<AuditEventsResponse> {
    return this.list({ workspaceId: null }, query)
  }

  listWorkspaceEvents(
    workspaceId: string,
    query: AuditEventsQuery,
  ): Promise<AuditEventsResponse> {
    return this.list({ workspaceId }, query)
  }

  private async list(
    where: Prisma.AuditEventWhereInput,
    query: AuditEventsQuery,
  ): Promise<AuditEventsResponse> {
    const { page, pageSize } = query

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

    const accountIds = rows.flatMap(({ actorId, targetId }) => [actorId, targetId])

    const summaries = await this.usersService.findSummariesByIds([
      ...new Set(accountIds.filter((id) => id !== null)),
    ])

    const accounts = new Map(summaries.map((account) => [account.id, account]))

    const events = rows.map((row) => toAuditEvent(row, accounts))

    return { events, total, page, pageSize }
  }
}
