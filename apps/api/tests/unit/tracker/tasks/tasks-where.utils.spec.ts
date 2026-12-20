import { describe, expect, test } from 'vitest'
import { tasksQuerySchema } from '@atrium/shared'
import {
  parseTaskNumber,
  toOlderThan,
  toOpenOrClosedSinceWhere,
  toPagination,
  toTaskListOrder,
  toTaskListWhere,
  weekOf,
} from '@modules/tracker/tasks/tasks-where.utils'
import { PROJECT_KEY, UNKNOWN_ID } from '@tests/support/constants'

const PROJECT_ID = UNKNOWN_ID

const USER_ID = '0195d6c0-0000-7000-8000-000000000002'

function whereOf(query: Record<string, string> = {}) {
  return toTaskListWhere(
    { projectId: PROJECT_ID, key: PROJECT_KEY, userId: USER_ID },
    tasksQuerySchema.parse(query),
  )
}

describe('toOlderThan', () => {
  test('keeps what is older than the cursor, or as old with a smaller id', () => {
    const createdAt = new Date('2026-12-20T10:00:00.000Z')

    expect(toOlderThan({ createdAt, id: 'b' })).toEqual({
      OR: [
        { createdAt: { lt: createdAt } },
        { createdAt: { equals: createdAt }, id: { lt: 'b' } },
      ],
    })
  })

  test('keeps everything without a cursor', () => {
    expect(toOlderThan(undefined)).toEqual({})
  })
})

describe('weekOf', () => {
  test.each([
    ['2026-12-07', '2026-12-07', '2026-12-13'],
    ['2026-12-09', '2026-12-07', '2026-12-13'],
    ['2026-12-13', '2026-12-07', '2026-12-13'],
    ['2026-12-14', '2026-12-14', '2026-12-20'],
    ['2027-01-01', '2026-12-28', '2027-01-03'],
    ['2028-03-01', '2028-02-28', '2028-03-05'],
  ])('puts %s in the week from %s to %s', (today, monday, sunday) => {
    const { start, end } = weekOf(today)

    expect(start.toISOString().slice(0, 10)).toBe(monday)
    expect(end.toISOString().slice(0, 10)).toBe(sunday)
  })
})

describe('parseTaskNumber', () => {
  test.each([
    ['1', 1],
    ['12', 12],
    ['WEB-12', 12],
    ['web-12', 12],
    [' 7 ', 7],
  ])('reads %s as the number %s', (search, number) => {
    expect(parseTaskNumber(search, PROJECT_KEY)).toBe(number)
  })

  test.each(['WEB-', 'API-12', 'WEB-12-3', 'fix 12', '1.5', '-3', 'WEB 12', '0'])(
    'reads %s as no number',
    (search) => {
      expect(parseTaskNumber(search, PROJECT_KEY)).toBeNull()
    },
  )

  test('reads a number past the database integer as no number', () => {
    expect(parseTaskNumber('2147483648', PROJECT_KEY)).toBeNull()
    expect(parseTaskNumber('2147483647', PROJECT_KEY)).toBe(2_147_483_647)
  })
})

describe('toPagination', () => {
  test('asks for every row without a page', () => {
    expect(toPagination(undefined, 20)).toEqual({})
  })

  test.each([
    [1, { skip: 0, take: 20 }],
    [3, { skip: 40, take: 20 }],
  ])('reads page %s as the rows to skip and take', (page, expected) => {
    expect(toPagination(page, 20)).toEqual(expected)
  })
})

describe('toTaskListOrder', () => {
  test('keeps the order of the board without a sort', () => {
    expect(toTaskListOrder()).toEqual([{ rank: 'asc' }, { id: 'asc' }])
    expect(toTaskListOrder(undefined, 'desc')).toEqual([
      { rank: 'asc' },
      { id: 'asc' },
    ])
  })

  test('breaks the ties by the task number, ascending in both directions', () => {
    expect(toTaskListOrder('priority')).toEqual([
      { priority: 'asc' },
      { number: 'asc' },
    ])
    expect(toTaskListOrder('priority', 'desc')).toEqual([
      { priority: 'desc' },
      { number: 'asc' },
    ])
  })

  test('puts an empty deadline and estimate last in either direction', () => {
    expect(toTaskListOrder('dueDate', 'desc')[0]).toEqual({
      dueDate: { sort: 'desc', nulls: 'last' },
    })
    expect(toTaskListOrder('estimate')[0]).toEqual({
      estimateMinutes: { sort: 'asc', nulls: 'last' },
    })
  })

  test('orders by status through its rank', () => {
    expect(toTaskListOrder('status', 'desc')).toEqual([
      { status: { rank: 'desc' } },
      { number: 'asc' },
    ])
  })

  test('sorts the number alone', () => {
    expect(toTaskListOrder('number', 'desc')).toEqual([{ number: 'desc' }])
  })

  test.each([
    ['title', 'title'],
    ['createdAt', 'createdAt'],
    ['updatedAt', 'updatedAt'],
  ] as const)('sorts by %s', (sort, field) => {
    expect(toTaskListOrder(sort)[0]).toEqual({ [field]: 'asc' })
  })
})

describe('toTaskListWhere', () => {
  test('scopes the list to the live tasks of the project and nothing else without a filter', () => {
    expect(whereOf()).toEqual({ projectId: PROJECT_ID, deletedAt: null })
  })

  test('scopes the list to the project whatever the filters', () => {
    expect(whereOf({ priority: 'high', search: 'x' })).toMatchObject({
      projectId: PROJECT_ID,
      deletedAt: null,
    })
  })

  test('ignores a filter with no values', () => {
    expect(whereOf({ priority: '', assignee: ',' })).toEqual({
      projectId: PROJECT_ID,
      deletedAt: null,
    })
  })

  test('reads me as the caller', () => {
    expect(whereOf({ assignee: 'me' })).toEqual({
      projectId: PROJECT_ID,
      deletedAt: null,
      AND: [{ OR: [{ assigneeId: { in: [USER_ID] } }] }],
    })
  })

  test('escapes the wildcards of a search so they match themselves', () => {
    expect(whereOf({ search: '50%_a\\b' })).toEqual({
      projectId: PROJECT_ID,
      deletedAt: null,
      AND: [
        { OR: [{ title: { contains: '50\\%\\_a\\\\b', mode: 'insensitive' } }] },
      ],
    })
  })

  test('reads none as the unassigned tasks', () => {
    expect(whereOf({ assignee: 'none' })).toEqual({
      projectId: PROJECT_ID,
      deletedAt: null,
      AND: [{ OR: [{ assigneeId: null }] }],
    })
  })
})

describe('toOpenOrClosedSinceWhere', () => {
  test('keeps the open tasks and those closed since the given moment', () => {
    const closedSince = new Date('2026-12-01T00:00:00.000Z')

    expect(toOpenOrClosedSinceWhere(closedSince)).toEqual({
      OR: [{ closedAt: null }, { closedAt: { gte: closedSince } }],
    })
  })
})
