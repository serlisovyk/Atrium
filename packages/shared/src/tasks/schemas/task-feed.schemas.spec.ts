import { describe, expect, test } from 'vitest'
import {
  taskFeedCursorSchema,
  taskFeedItemSchema,
  taskFeedQuerySchema,
  taskFeedResponseSchema,
} from './task-feed.schemas'

const ID = '0195d6c0-0000-7000-8000-000000000001'

const OTHER_ID = '0195d6c0-0000-7000-8000-000000000002'

const CURSOR = `2026-12-09T10:00:00.000Z_${ID}`

const PERSON = { id: OTHER_ID, name: 'Anya', avatarUrl: null }

const STATUS = { id: ID, name: 'In progress', color: 'yellow', category: 'started' }

const BASE = { id: ID, createdAt: '2026-12-09T10:00:00.000Z' }

const EVENT = { kind: 'event', ...BASE, actor: PERSON }

const COMMENT = {
  kind: 'comment',
  ...BASE,
  author: PERSON,
  body: 'Looks good',
  editedAt: null,
}

describe('taskFeedCursorSchema', () => {
  test('accepts a time and an id joined by an underscore', () => {
    expect(taskFeedCursorSchema.parse(CURSOR)).toBe(CURSOR)
  })

  test.each([
    ['an empty string', ''],
    ['an id alone', ID],
    ['a time alone', '2026-12-09T10:00:00.000Z'],
    ['a time that is not ISO', `yesterday_${ID}`],
    ['an id that is not a uuid', '2026-12-09T10:00:00.000Z_42'],
  ])('rejects %s', (_name, cursor) => {
    expect(taskFeedCursorSchema.safeParse(cursor).success).toBe(false)
  })
})

describe('taskFeedQuerySchema', () => {
  test('defaults to 30 items and no cursor', () => {
    expect(taskFeedQuerySchema.parse({})).toEqual({ limit: 30 })
  })

  test('reads the limit and the cursor from a query string', () => {
    expect(taskFeedQuerySchema.parse({ limit: '100', cursor: CURSOR })).toEqual({
      limit: 100,
      cursor: CURSOR,
    })
  })

  test.each([
    [{ limit: '0' }],
    [{ limit: '101' }],
    [{ limit: 'x' }],
    [{ cursor: 'x' }],
  ])('rejects %j', (query) => {
    expect(taskFeedQuerySchema.safeParse(query).success).toBe(false)
  })
})

describe('taskFeedItemSchema', () => {
  test('accepts a comment', () => {
    expect(taskFeedItemSchema.parse(COMMENT)).toEqual(COMMENT)
  })

  test('accepts a comment whose author is gone', () => {
    const orphan = { ...COMMENT, author: null }

    expect(taskFeedItemSchema.parse(orphan)).toEqual(orphan)
  })

  test.each([
    { type: 'created', before: null, after: null },
    {
      type: 'status_changed',
      before: {
        category: 'unstarted',
        status: { ...STATUS, category: 'unstarted' },
      },
      after: { category: 'started', status: STATUS },
    },
    {
      type: 'status_changed',
      before: { category: 'unstarted', status: null },
      after: { category: 'started', status: STATUS },
    },
    {
      type: 'assignee_changed',
      before: { assigneeId: null, assignee: null },
      after: { assigneeId: OTHER_ID, assignee: PERSON },
    },
    {
      type: 'priority_changed',
      before: { priority: 'none' },
      after: { priority: 'high' },
    },
    { type: 'title_changed', before: { title: 'A' }, after: { title: 'B' } },
    { type: 'description_changed', before: null, after: null },
    {
      type: 'labels_changed',
      before: { labels: [] },
      after: { labels: [{ id: ID, name: 'bug', color: 'red' }] },
    },
    {
      type: 'sprint_changed',
      before: { sprintId: null, sprint: null },
      after: { sprintId: ID, sprint: { id: ID, name: 'Sprint 1' } },
    },
    {
      type: 'link_added',
      before: null,
      after: {
        linkType: 'blocks',
        group: 'blockedBy',
        task: { key: 'WEB-3', title: 'Draw' },
      },
    },
    {
      type: 'link_removed',
      before: { linkType: 'relates', group: 'relates', task: null },
      after: null,
    },
  ])('accepts an event of the kind $type', (change) => {
    const event = { ...EVENT, ...change }

    expect(taskFeedItemSchema.parse(event)).toEqual(event)
  })

  test('accepts an event whose actor is gone', () => {
    const event = {
      ...EVENT,
      actor: null,
      type: 'created',
      before: null,
      after: null,
    }

    expect(taskFeedItemSchema.parse(event)).toEqual(event)
  })

  test('rejects a status change that holds the id only', () => {
    const event = {
      ...EVENT,
      type: 'status_changed',
      before: { statusId: ID, category: 'started' },
      after: { statusId: ID, category: 'done' },
    }

    expect(taskFeedItemSchema.safeParse(event).success).toBe(false)
  })

  test('rejects an event with the values of another kind', () => {
    const event = {
      ...EVENT,
      type: 'priority_changed',
      before: { title: 'A' },
      after: { title: 'B' },
    }

    expect(taskFeedItemSchema.safeParse(event).success).toBe(false)
  })

  test('rejects an item of an unknown kind', () => {
    expect(taskFeedItemSchema.safeParse({ ...COMMENT, kind: 'note' }).success).toBe(
      false,
    )
  })
})

describe('taskFeedResponseSchema', () => {
  test('accepts a page with the cursor of the next one', () => {
    const page = { items: [COMMENT], nextCursor: CURSOR }

    expect(taskFeedResponseSchema.parse(page)).toEqual(page)
  })

  test('accepts the last page', () => {
    const page = { items: [], nextCursor: null }

    expect(taskFeedResponseSchema.parse(page)).toEqual(page)
  })
})
