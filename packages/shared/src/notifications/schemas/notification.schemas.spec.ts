import { describe, expect, test } from 'vitest'
import {
  notificationCursorSchema,
  notificationParamsSchema,
  notificationSchema,
  notificationsQuerySchema,
  notificationsResponseSchema,
  notificationTypeSchema,
  unreadCountResponseSchema,
} from './notification.schemas'

const ID = '0195d6c0-0000-7000-8000-000000000001'

const OTHER_ID = '0195d6c0-0000-7000-8000-000000000002'

const CURSOR = `2026-12-16T10:00:00.000Z_${ID}`

const NOTIFICATION = {
  id: ID,
  type: 'task_assigned',
  createdAt: '2026-12-16T10:00:00.000Z',
  readAt: null,
  actor: { id: OTHER_ID, name: 'Olena', avatarUrl: null },
  workspace: { id: ID, slug: 'team', name: 'Team' },
  project: { id: ID, key: 'WEB', name: 'Website' },
  task: { id: ID, number: 12, title: 'Fix the login', projectKey: 'WEB' },
  data: {},
}

const BARE_NOTIFICATION = {
  ...NOTIFICATION,
  actor: null,
  workspace: null,
  project: null,
  task: null,
}

describe('notificationCursorSchema', () => {
  test('accepts a time and an id joined by an underscore', () => {
    expect(notificationCursorSchema.parse(CURSOR)).toBe(CURSOR)
  })

  test.each([
    ['an empty string', ''],
    ['an id alone', ID],
    ['a time alone', '2026-12-16T10:00:00.000Z'],
    ['a time that is not ISO', `yesterday_${ID}`],
    ['an id that is not a uuid', '2026-12-16T10:00:00.000Z_42'],
  ])('rejects %s', (_name, cursor) => {
    expect(notificationCursorSchema.safeParse(cursor).success).toBe(false)
  })
})

describe('notificationTypeSchema', () => {
  test.each([
    'task_assigned',
    'task_status_changed',
    'task_commented',
    'project_guest_added',
    'invite_accepted',
    'comment_mention',
    'task_due_soon',
    'task_overdue',
  ])('accepts %s', (type) => {
    expect(notificationTypeSchema.parse(type)).toBe(type)
  })

  test('rejects a type nothing creates', () => {
    expect(notificationTypeSchema.safeParse('mention_all').success).toBe(false)
  })
})

describe('notificationsQuerySchema', () => {
  test('takes no cursor and no filter by default', () => {
    expect(notificationsQuerySchema.parse({})).toEqual({})
  })

  test('reads the cursor and the unread filter from a query string', () => {
    expect(
      notificationsQuerySchema.parse({ cursor: CURSOR, unread: 'true' }),
    ).toEqual({ cursor: CURSOR, unread: 'true' })
  })

  test.each([[{ unread: 'false' }], [{ unread: '1' }], [{ cursor: 'x' }]])(
    'rejects %j',
    (query) => {
      expect(notificationsQuerySchema.safeParse(query).success).toBe(false)
    },
  )
})

describe('notificationParamsSchema', () => {
  test('accepts a uuid', () => {
    expect(notificationParamsSchema.parse({ id: ID })).toEqual({ id: ID })
  })

  test('rejects anything else', () => {
    expect(notificationParamsSchema.safeParse({ id: 'x' }).success).toBe(false)
  })
})

describe('notificationSchema', () => {
  test('accepts an unread notification with all its objects', () => {
    expect(notificationSchema.parse(NOTIFICATION)).toEqual(NOTIFICATION)
  })

  test('accepts a read one without objects and with data', () => {
    const notification = {
      ...BARE_NOTIFICATION,
      readAt: '2026-12-16T11:00:00.000Z',
      data: { commentId: ID },
    }

    expect(notificationSchema.parse(notification)).toEqual(notification)
  })

  test('rejects an unknown type', () => {
    expect(
      notificationSchema.safeParse({ ...NOTIFICATION, type: 'mention' }).success,
    ).toBe(false)
  })

  test('rejects data that is not an object', () => {
    expect(
      notificationSchema.safeParse({ ...NOTIFICATION, data: 'x' }).success,
    ).toBe(false)
  })
})

describe('notificationsResponseSchema', () => {
  test('accepts a page with a cursor', () => {
    const page = { items: [NOTIFICATION], nextCursor: CURSOR }

    expect(notificationsResponseSchema.parse(page)).toEqual(page)
  })

  test('accepts the last page', () => {
    const page = { items: [], nextCursor: null }

    expect(notificationsResponseSchema.parse(page)).toEqual(page)
  })
})

describe('unreadCountResponseSchema', () => {
  test('accepts a count', () => {
    expect(unreadCountResponseSchema.parse({ count: 3 })).toEqual({ count: 3 })
  })

  test('rejects a negative count', () => {
    expect(unreadCountResponseSchema.safeParse({ count: -1 }).success).toBe(false)
  })
})
