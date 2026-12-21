import { describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE, type AuditEventsQuery } from '@atrium/shared'
import {
  auditEventCountQuery,
  auditEventIdsQuery,
  toAuditConditions,
} from '@modules/platform/audit/audit.sql'

const WORKSPACE_ID = '9d3b8e0a-2f6c-4b1d-8a7e-4c5d6e7f8091'

const ACTOR_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const QUERY: AuditEventsQuery = { page: 1, pageSize: 20 }

function flatten(text: string) {
  return text.replaceAll(/\s+/g, ' ').trim()
}

describe('toAuditConditions', () => {
  test('holds only the scope of a workspace when there is no filter', () => {
    const sql = toAuditConditions({ workspaceId: WORKSPACE_ID }, QUERY, [])

    expect(flatten(sql.text)).toBe('workspace_id = $1::uuid')
    expect(sql.values).toEqual([WORKSPACE_ID])
  })

  test('holds the events without a workspace as the scope of the account log', () => {
    const sql = toAuditConditions({ workspaceId: null }, QUERY, [])

    expect(flatten(sql.text)).toBe('workspace_id IS NULL')
    expect(sql.values).toEqual([])
  })

  test('adds a condition for the type, the actor and the days, after the scope', () => {
    const sql = toAuditConditions(
      { workspaceId: WORKSPACE_ID },
      {
        ...QUERY,
        type: [AUDIT_EVENT_TYPE.PROJECT_DELETED, AUDIT_EVENT_TYPE.PROJECT_ARCHIVED],
        actorId: ACTOR_ID,
        from: '2026-11-01',
        to: '2026-11-30',
      },
      [],
    )

    expect(flatten(sql.text)).toBe(
      'workspace_id = $1::uuid AND type = ANY($2::audit_event_type[]) AND actor_id = $3::uuid AND created_at >= $4 AND created_at < $5',
    )
    expect(sql.values).toEqual([
      WORKSPACE_ID,
      ['project_deleted', 'project_archived'],
      ACTOR_ID,
      new Date('2026-11-01T00:00:00.000Z'),
      new Date('2026-12-01T00:00:00.000Z'),
    ])
  })

  test('ends the period before the day after it, also across a year', () => {
    const sql = toAuditConditions(
      { workspaceId: null },
      { ...QUERY, to: '2026-12-31' },
      [],
    )

    expect(sql.values).toEqual([new Date('2027-01-01T00:00:00.000Z')])
  })

  test('matches the text by the accounts and by the details, the text a parameter with its wildcards escaped', () => {
    const sql = toAuditConditions(
      { workspaceId: null },
      { ...QUERY, searchTerm: "50%_x'; --" },
      ['account-1'],
    )

    expect(flatten(sql.text)).toBe(
      'workspace_id IS NULL AND ( actor_id = ANY($1::uuid[]) OR target_id = ANY($2::uuid[]) OR details::text ILIKE $3 )',
    )
    expect(sql.values).toEqual([
      ['account-1'],
      ['account-1'],
      String.raw`%50\%\_x'; --%`,
    ])
  })
})

describe('auditEventIdsQuery and auditEventCountQuery', () => {
  const conditions = toAuditConditions({ workspaceId: WORKSPACE_ID }, QUERY, [])

  test('selects a page of ids, newest first, ties by id', () => {
    const sql = auditEventIdsQuery(conditions, 3, 20)

    expect(flatten(sql.text)).toBe(
      'SELECT id FROM audit_events WHERE workspace_id = $1::uuid ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3',
    )
    expect(sql.values).toEqual([WORKSPACE_ID, 20, 40])
  })

  test('counts the events of the same conditions', () => {
    const sql = auditEventCountQuery(conditions)

    expect(flatten(sql.text)).toBe(
      'SELECT count(*)::int AS total FROM audit_events WHERE workspace_id = $1::uuid',
    )
    expect(sql.values).toEqual([WORKSPACE_ID])
  })
})
