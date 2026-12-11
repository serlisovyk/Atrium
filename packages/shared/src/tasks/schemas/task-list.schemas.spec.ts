import { describe, expect, test } from 'vitest'
import { toFieldErrorCode } from '@/errors'
import { tasksQuerySchema } from './task-list.schemas'

const ID = '0195d6c0-0000-7000-8000-000000000001'

const OTHER_ID = '0195d6c0-0000-7000-8000-000000000002'

const PAGE_SIZE_DEFAULT = { pageSize: 50 }

function issuesOf(input: unknown) {
  const result = tasksQuerySchema.safeParse(input)

  if (result.success) return {}

  return Object.fromEntries(
    result.error.issues.map((issue) => [
      issue.path.join('.'),
      toFieldErrorCode(issue),
    ]),
  )
}

describe('tasksQuerySchema', () => {
  test('accepts no parameter at all', () => {
    expect(tasksQuerySchema.parse({})).toEqual(PAGE_SIZE_DEFAULT)
  })

  test('splits a comma-separated list into its values', () => {
    expect(
      tasksQuerySchema.parse({
        statusId: `${ID},${OTHER_ID}`,
        category: 'started,done',
        priority: 'high,urgent',
        labelId: ID,
        assignee: `me,none,${ID}`,
      }),
    ).toEqual({
      ...PAGE_SIZE_DEFAULT,
      statusId: [ID, OTHER_ID],
      category: ['started', 'done'],
      priority: ['high', 'urgent'],
      labelId: [ID],
      assignee: ['me', 'none', ID],
    })
  })

  test('takes sprint ids and the keywords none, active and all', () => {
    expect(tasksQuerySchema.parse({ sprint: `${ID},none,active,all` })).toEqual({
      ...PAGE_SIZE_DEFAULT,
      sprint: [ID, 'none', 'active', 'all'],
    })
    expect(issuesOf({ sprint: 'current' })).toEqual({ 'sprint.0': 'INVALID' })
  })

  test('treats an empty list as no filter', () => {
    expect(tasksQuerySchema.parse({ priority: '', labelId: ',' })).toEqual({
      ...PAGE_SIZE_DEFAULT,
      priority: [],
      labelId: [],
    })
  })

  test('rejects a value that is not in the list of the parameter', () => {
    expect(issuesOf({ priority: 'high,huge' })).toEqual({ 'priority.1': 'INVALID' })
    expect(issuesOf({ category: 'open' })).toEqual({ 'category.0': 'INVALID' })
    expect(issuesOf({ statusId: 'nope' })).toEqual({ 'statusId.0': 'INVALID' })
    expect(issuesOf({ assignee: 'someone' })).toEqual({ 'assignee.0': 'INVALID' })
    expect(issuesOf({ deadline: 'soon', today: '2026-12-09' })).toEqual({
      'deadline.0': 'INVALID',
    })
  })

  test('rejects a list of more than 50 values', () => {
    expect(issuesOf({ labelId: Array(51).fill(ID).join(',') })).toEqual({
      labelId: 'TOO_LONG',
    })
  })

  test.each(['overdue', 'thisWeek', 'none,overdue'])(
    'requires today for the deadline %s',
    (deadline) => {
      expect(issuesOf({ deadline })).toEqual({ today: 'REQUIRED' })
      expect(tasksQuerySchema.parse({ deadline, today: '2026-12-09' }).today).toBe(
        '2026-12-09',
      )
    },
  )

  test('needs no today for tasks without a deadline', () => {
    expect(tasksQuerySchema.parse({ deadline: 'none' })).toEqual({
      ...PAGE_SIZE_DEFAULT,
      deadline: ['none'],
    })
  })

  test('rejects a malformed today', () => {
    expect(issuesOf({ today: '09.12.2026' })).toEqual({ today: 'INVALID' })
    expect(issuesOf({ today: '2026-02-30' })).toEqual({ today: 'INVALID' })
  })

  test('trims the search and limits it to 100 characters', () => {
    expect(tasksQuerySchema.parse({ search: '  WEB-12 ' }).search).toBe('WEB-12')
    expect(issuesOf({ search: 'a'.repeat(101) })).toEqual({ search: 'TOO_LONG' })
    expect(issuesOf({ search: '   ' })).toEqual({ search: 'REQUIRED' })
  })

  test('accepts every sort column and both directions', () => {
    for (const sort of [
      'number',
      'title',
      'status',
      'priority',
      'dueDate',
      'estimate',
      'createdAt',
      'updatedAt',
    ]) {
      expect(tasksQuerySchema.parse({ sort, direction: 'desc' })).toEqual({
        ...PAGE_SIZE_DEFAULT,
        sort,
        direction: 'desc',
      })
    }

    expect(issuesOf({ sort: 'assignee' })).toEqual({ sort: 'INVALID' })
    expect(issuesOf({ direction: 'up' })).toEqual({ direction: 'INVALID' })
  })

  test('reads the page and the size as numbers, the size is 50 by default', () => {
    expect(tasksQuerySchema.parse({ page: '2' })).toEqual({ page: 2, pageSize: 50 })
    expect(tasksQuerySchema.parse({ page: '1', pageSize: '100' })).toEqual({
      page: 1,
      pageSize: 100,
    })
  })

  test('rejects a page or a size out of range', () => {
    expect(issuesOf({ page: '0' })).toEqual({ page: 'TOO_SHORT' })
    expect(issuesOf({ page: '10001' })).toEqual({ page: 'TOO_LONG' })
    expect(issuesOf({ page: '1', pageSize: '101' })).toEqual({
      pageSize: 'TOO_LONG',
    })
  })
})
