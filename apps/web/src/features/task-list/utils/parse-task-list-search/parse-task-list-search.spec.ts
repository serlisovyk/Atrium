import { describe, expect, test } from 'vitest'
import { parseTaskListSearch } from './parse-task-list-search'

const STATUS_ID = 'a0000000-0000-4000-8000-000000000002'
const OTHER_STATUS_ID = 'a0000000-0000-4000-8000-000000000003'

describe('parseTaskListSearch', () => {
  test('keeps every valid param as it is', () => {
    const raw = {
      view: 'list',
      statusId: `${STATUS_ID},${OTHER_STATUS_ID}`,
      assignee: 'me,none',
      labelId: STATUS_ID,
      priority: 'high,urgent',
      deadline: 'overdue',
      sprint: `none,active,${STATUS_ID}`,
      search: 'footer',
      sort: 'dueDate',
      direction: 'desc',
      page: 2,
    }

    expect(parseTaskListSearch(raw)).toEqual(raw)
  })

  test('gives an empty search for an empty address', () => {
    expect(parseTaskListSearch({})).toEqual({})
  })

  test('drops only the params that fail the schema of the list request', () => {
    const search = parseTaskListSearch({
      view: 'list',
      statusId: 'not-an-id',
      priority: 'high,bogus',
      deadline: 'someday',
      sprint: 'next',
      sort: 'assignee',
      direction: 'sideways',
      page: 0,
      assignee: 'me',
    })

    expect(search).toEqual({ view: 'list', assignee: 'me' })
  })

  test('takes an unknown view for the board', () => {
    expect(parseTaskListSearch({ view: 'table' })).toEqual({})
  })

  test('reads a number the router parsed as text', () => {
    expect(parseTaskListSearch({ search: 12 })).toEqual({ search: '12' })
  })

  test('reads a page given as text', () => {
    expect(parseTaskListSearch({ page: '3' })).toEqual({ page: 3 })
  })

  test('drops a search of spaces and a search that is too long', () => {
    expect(parseTaskListSearch({ search: '   ' })).toEqual({})
    expect(parseTaskListSearch({ search: 'a'.repeat(101) })).toEqual({})
  })

  test('drops values that are not text or numbers', () => {
    expect(
      parseTaskListSearch({ priority: ['high'], search: { a: 1 }, page: null }),
    ).toEqual({})
  })

  test('keeps the time view and a valid period', () => {
    const raw = { view: 'time', from: '2026-12-01', to: '2026-12-31' }

    expect(parseTaskListSearch(raw)).toEqual(raw)
  })

  test.each([
    { from: '2026-12-01' },
    { to: '2026-12-31' },
    { from: '2026-12-31', to: '2026-12-01' },
    { from: '2026-12-1', to: '2026-12-31' },
    { from: '2026-01-01', to: '2027-01-02' },
    { from: 20261201, to: '2026-12-31' },
  ])('drops both days of the period %j', (days) => {
    expect(parseTaskListSearch({ view: 'time', ...days })).toEqual({ view: 'time' })
  })

  test('never lets the date of the request into the address', () => {
    expect(parseTaskListSearch({ today: '2026-12-11', pageSize: 5 })).toEqual({})
  })
})
