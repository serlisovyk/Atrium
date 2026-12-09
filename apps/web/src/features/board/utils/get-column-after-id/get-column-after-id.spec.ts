import { describe, expect, test } from 'vitest'
import {
  BACKLOG_STATUS,
  DONE_STATUS,
  IN_PROGRESS_STATUS,
  STATUSES,
  TODO_STATUS,
} from '@features/tasks/testing'
import { getColumnAfterId } from './get-column-after-id'

describe('getColumnAfterId', () => {
  test('names the column that stays before it when it moves right', () => {
    expect(
      getColumnAfterId(STATUSES, BACKLOG_STATUS.id, IN_PROGRESS_STATUS.id),
    ).toBe(IN_PROGRESS_STATUS.id)
  })

  test('names the column that stays before it when it moves left', () => {
    expect(getColumnAfterId(STATUSES, DONE_STATUS.id, TODO_STATUS.id)).toBe(
      BACKLOG_STATUS.id,
    )
  })

  test('names nobody when it becomes the first column', () => {
    expect(getColumnAfterId(STATUSES, TODO_STATUS.id, BACKLOG_STATUS.id)).toBeNull()
  })

  test('has nothing to send when the column stays where it is', () => {
    expect(
      getColumnAfterId(STATUSES, TODO_STATUS.id, TODO_STATUS.id),
    ).toBeUndefined()
  })

  test('has nothing to send for a column that is not on the board', () => {
    expect(
      getColumnAfterId(
        STATUSES,
        TODO_STATUS.id,
        'c0000000-0000-4000-8000-000000000001',
      ),
    ).toBeUndefined()
  })
})
