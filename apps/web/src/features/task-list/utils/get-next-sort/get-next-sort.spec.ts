import { describe, expect, test } from 'vitest'
import { getNextSort } from './get-next-sort'

describe('getNextSort', () => {
  test('sorts a new column ascending', () => {
    expect(getNextSort({}, 'title')).toEqual({
      sort: 'title',
      direction: undefined,
    })
  })

  test('replaces the sort of another column and starts ascending', () => {
    expect(getNextSort({ sort: 'title', direction: 'desc' }, 'dueDate')).toEqual({
      sort: 'dueDate',
      direction: undefined,
    })
  })

  test('turns an ascending sort descending', () => {
    expect(getNextSort({ sort: 'title' }, 'title')).toEqual({
      sort: 'title',
      direction: 'desc',
    })
    expect(getNextSort({ sort: 'title', direction: 'asc' }, 'title')).toEqual({
      sort: 'title',
      direction: 'desc',
    })
  })

  test('clears a descending sort', () => {
    expect(getNextSort({ sort: 'title', direction: 'desc' }, 'title')).toEqual({
      sort: undefined,
      direction: undefined,
    })
  })
})
