import { describe, expect, test } from 'vitest'
import { parseMyTasksSearch } from './parse-my-tasks-search'

describe('parseMyTasksSearch', () => {
  test('keeps the board view', () => {
    expect(parseMyTasksSearch({ view: 'board' })).toEqual({ view: 'board' })
  })

  test.each([['list'], ['backlog'], ['table'], [''], [3], [null]])(
    'takes %s for the list',
    (view) => {
      expect(parseMyTasksSearch({ view }).view).toBeUndefined()
    },
  )

  test('takes no view for the list and drops other params', () => {
    expect(parseMyTasksSearch({ page: 2 }).view).toBeUndefined()
    expect(parseMyTasksSearch({ view: 'board', page: 2 })).toEqual({ view: 'board' })
  })
})
