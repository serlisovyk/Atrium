import { Injectable } from '@nestjs/common'
import type { AuditEventsQuery, AuditEventsResponse } from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { PrismaService, type DbClient } from '@common/prisma'
import { toAuditEvent } from './audit.utils'
import { AUDIT_EVENT_SELECT } from './audit.constants'
import type {
  AuditEventCountRow,
  AuditEventIdRow,
  AuditEventInput,
  AuditEventRow,
  AuditScope,
} from './audit.types'
import {
  auditEventCountQuery,
  auditEventIdsQuery,
  toAuditConditions,
} from './audit.sql'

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

  private async findAccountIds(text: string | undefined): Promise<string[]> {
    if (text === undefined) return []

    return this.usersService.findIdsBySearchTerm(text)
  }

  private async findRowsInOrder(
    scope: AuditScope,
    ids: string[],
  ): Promise<AuditEventRow[]> {
    const rows = await this.prisma.auditEvent.findMany({
      where: { ...scope, id: { in: ids } },
      select: AUDIT_EVENT_SELECT,
    })

    const rowsById = new Map(rows.map((row) => [row.id, row]))

    return ids.map((id) => rowsById.get(id)).filter((row) => row !== undefined)
  }

  private async list(
    scope: AuditScope,
    query: AuditEventsQuery,
  ): Promise<AuditEventsResponse> {
    const { page, pageSize, q } = query

    const textAccountIds = await this.findAccountIds(q)

    const conditions = toAuditConditions(scope, query, textAccountIds)

    const [idRows, countRows] = await Promise.all([
      this.prisma.$queryRaw<AuditEventIdRow[]>(
        auditEventIdsQuery(conditions, page, pageSize),
      ),
      this.prisma.$queryRaw<AuditEventCountRow[]>(auditEventCountQuery(conditions)),
    ])

    const total = countRows[0]?.total ?? 0

    const rows = await this.findRowsInOrder(
      scope,
      idRows.map(({ id }) => id),
    )

    const accountIds = rows.flatMap(({ actorId, targetId }) => [actorId, targetId])

    const summaries = await this.usersService.findSummariesByIds([
      ...new Set(accountIds.filter((id) => id !== null)),
    ])

    const accounts = new Map(summaries.map((account) => [account.id, account]))

    const events = rows.map((row) => toAuditEvent(row, accounts))

    return { events, total, page, pageSize }
  }
}
