import { Injectable } from '@nestjs/common'
import type { AuditEventsQuery, AuditEventsResponse } from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { AuditRepository } from './audit.repository'
import { toAuditEvent } from './audit.utils'
import type { AuditEventInput, AuditEventRow, AuditScope } from './audit.types'

@Injectable()
export class AuditService {
  constructor(
    private readonly auditRepository: AuditRepository,
    private readonly usersService: UsersService,
  ) {}

  record(event: AuditEventInput): Promise<void> {
    return this.auditRepository.insert(event)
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
    const rows = await this.auditRepository.selectByIds(scope, ids)

    const rowsById = new Map(rows.map((row) => [row.id, row]))

    const orderedRows = ids.map((id) => rowsById.get(id))

    return orderedRows.filter((row) => row !== undefined)
  }

  private async list(
    scope: AuditScope,
    query: AuditEventsQuery,
  ): Promise<AuditEventsResponse> {
    const { page, pageSize, searchTerm } = query

    const textAccountIds = await this.findAccountIds(searchTerm)

    const { ids, total } = await this.auditRepository.selectPageOfIds(
      scope,
      query,
      textAccountIds,
    )

    const rows = await this.findRowsInOrder(scope, ids)

    const accountIds = rows.flatMap(({ actorId, targetId }) => [actorId, targetId])

    const summaries = await this.usersService.findSummariesByIds([
      ...new Set(accountIds.filter((id) => id !== null)),
    ])

    const accounts = new Map(summaries.map((account) => [account.id, account]))

    const events = rows.map((row) => toAuditEvent(row, accounts))

    return { events, total, page, pageSize }
  }
}
