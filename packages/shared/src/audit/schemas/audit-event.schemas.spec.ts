import { describe, expect, test } from 'vitest'
import {
  auditEventSchema,
  auditEventsQuerySchema,
  auditEventsWithoutActorQuerySchema,
  auditEventsResponseSchema,
  auditEventTypeSchema,
} from './audit-event.schemas'

const ACCOUNT = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  avatarUrl: null,
}

const EVENT = {
  id: '0195d6c0-0000-7000-8000-000000000001',
  type: 'password_changed',
  actor: ACCOUNT,
  target: ACCOUNT,
  reason: null,
  details: null,
  createdAt: '2026-12-06T09:30:00.000Z',
}

describe('auditEventTypeSchema', () => {
  test.each([
    'password_changed',
    'logged_out_everywhere',
    'reset_link_created',
    'password_reset',
    'account_banned',
    'account_unbanned',
    'workspace_created',
    'workspace_renamed',
    'workspace_slug_changed',
    'workspace_deleted',
    'ownership_transferred',
    'invite_created',
    'invite_revoked',
    'invite_used',
    'member_role_changed',
    'member_removed',
    'member_left',
    'project_created',
    'project_guest_added',
    'project_guest_removed',
    'project_renamed',
    'project_archived',
    'project_restored',
    'project_deleted',
  ])('accepts %s', (type) => {
    expect(auditEventTypeSchema.parse(type)).toBe(type)
  })

  test.each(['', 'login', 'PASSWORD_CHANGED'])('rejects "%s"', (type) => {
    expect(auditEventTypeSchema.safeParse(type).success).toBe(false)
  })
})

describe('auditEventSchema', () => {
  test('accepts an event without a reason', () => {
    expect(auditEventSchema.parse(EVENT)).toEqual(EVENT)
  })

  test('accepts a ban with its reason', () => {
    const ban = { ...EVENT, type: 'account_banned', reason: 'Spam' }

    expect(auditEventSchema.parse(ban)).toEqual(ban)
  })

  test('accepts a workspace event with no target and its details', () => {
    const rename = {
      ...EVENT,
      type: 'workspace_renamed',
      target: null,
      details: { from: 'Old', to: 'New' },
    }

    expect(auditEventSchema.parse(rename)).toEqual(rename)
  })

  test('rejects details that are not strings', () => {
    expect(
      auditEventSchema.safeParse({ ...EVENT, details: { from: 1 } }).success,
    ).toBe(false)
  })

  test('accepts an actor or a target that no longer exists', () => {
    const orphan = { ...EVENT, actor: null, target: null }

    expect(auditEventSchema.parse(orphan)).toEqual(orphan)
  })

  test('keeps only the listed fields of the event and of the account', () => {
    const parsed = auditEventSchema.parse({
      ...EVENT,
      workspaceId: ACCOUNT.id,
      actor: { ...ACCOUNT, passwordHash: '$argon2id$x' },
    })

    expect(parsed).toEqual(EVENT)
  })

  test.each(['type', 'actor', 'target', 'reason', 'details', 'createdAt'])(
    'rejects an event without the %s',
    (field) => {
      expect(
        auditEventSchema.safeParse({ ...EVENT, [field]: undefined }).success,
      ).toBe(false)
    },
  )

  test('rejects a time that is not a date', () => {
    expect(
      auditEventSchema.safeParse({ ...EVENT, createdAt: 'yesterday' }).success,
    ).toBe(false)
  })
})

describe('auditEventsQuerySchema', () => {
  test('reads the filters of a query string', () => {
    expect(
      auditEventsQuerySchema.parse({
        searchTerm: '  Marta ',
        type: 'project_deleted, project_archived',
        actorId: ACCOUNT.id,
        from: '2026-11-01',
        to: '2026-11-30',
      }),
    ).toEqual({
      searchTerm: 'Marta',
      type: ['project_deleted', 'project_archived'],
      actorId: ACCOUNT.id,
      from: '2026-11-01',
      to: '2026-11-30',
      page: 1,
      pageSize: 20,
    })
  })

  test('accepts one day as both ends of the period', () => {
    const query = { from: '2026-11-01', to: '2026-11-01' }

    expect(auditEventsQuerySchema.safeParse(query).success).toBe(true)
  })

  test.each([
    ['an empty text', { searchTerm: '' }],
    ['a blank text', { searchTerm: '   ' }],
    ['a text over 100 characters', { searchTerm: 'a'.repeat(101) }],
    ['an empty type', { type: '' }],
    ['a type that does not exist', { type: 'login' }],
    ['a list with a type that does not exist', { type: 'project_deleted,login' }],
    ['a type in capitals', { type: 'PROJECT_DELETED' }],
    ['more than 50 types', { type: Array(51).fill('project_deleted').join(',') }],
    ['an actor that is not a uuid', { actorId: 'ada' }],
    ['a date that is not a day', { from: 'yesterday' }],
    ['a day with a time', { to: '2026-11-01T10:00:00Z' }],
    ['a day that does not exist', { from: '2026-02-30' }],
    ['a start after the end', { from: '2026-11-02', to: '2026-11-01' }],
  ])('rejects %s', (_label, query) => {
    expect(auditEventsQuerySchema.safeParse(query).success).toBe(false)
  })

  test('names the end of the period when the start is after it', () => {
    const result = auditEventsQuerySchema.safeParse({
      from: '2026-11-02',
      to: '2026-11-01',
    })

    expect(result.error?.issues.map(({ path }) => path)).toEqual([['to']])
  })

  test('defaults the first page of 20 events', () => {
    expect(auditEventsQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 })
  })

  test('reads the numbers of a query string', () => {
    expect(auditEventsQuerySchema.parse({ page: '3', pageSize: '50' })).toEqual({
      page: 3,
      pageSize: 50,
    })
  })

  test.each([
    ['a page of 0', { page: '0' }],
    ['a page over 10000', { page: '10001' }],
    ['a fractional page', { page: '1.5' }],
    ['a page that is not a number', { page: 'abc' }],
    ['an empty page', { page: '' }],
    ['a page size of 0', { pageSize: '0' }],
    ['a page size over 100', { pageSize: '101' }],
  ])('rejects %s', (_label, query) => {
    expect(auditEventsQuerySchema.safeParse(query).success).toBe(false)
  })

  test.each([
    ['a page of 10000', { page: '10000' }],
    ['a page size of 100', { pageSize: '100' }],
  ])('accepts %s', (_label, query) => {
    expect(auditEventsQuerySchema.safeParse(query).success).toBe(true)
  })
})

describe('auditEventsResponseSchema', () => {
  test('accepts a page of events', () => {
    const response = { events: [EVENT], total: 41, page: 2, pageSize: 20 }

    expect(auditEventsResponseSchema.parse(response)).toEqual(response)
  })

  test('accepts an empty page', () => {
    const response = { events: [], total: 0, page: 1, pageSize: 20 }

    expect(auditEventsResponseSchema.parse(response)).toEqual(response)
  })

  test('rejects a response without the total', () => {
    const response = { events: [EVENT], page: 1, pageSize: 20 }

    expect(auditEventsResponseSchema.safeParse(response).success).toBe(false)
  })

  test('rejects a negative total', () => {
    const response = { events: [], total: -1, page: 1, pageSize: 20 }

    expect(auditEventsResponseSchema.safeParse(response).success).toBe(false)
  })
})

describe('auditEventsWithoutActorQuerySchema', () => {
  test('drops the actor filter and keeps the rest of the query', () => {
    const query = auditEventsWithoutActorQuerySchema.parse({
      actorId: ACCOUNT.id,
      searchTerm: 'ada',
    })

    expect(query).toEqual({ page: 1, pageSize: 20, searchTerm: 'ada' })
  })

  test('rejects dates in the wrong order', () => {
    const result = auditEventsWithoutActorQuerySchema.safeParse({
      from: '2026-12-02',
      to: '2026-12-01',
    })

    expect(result.success).toBe(false)
  })
})
