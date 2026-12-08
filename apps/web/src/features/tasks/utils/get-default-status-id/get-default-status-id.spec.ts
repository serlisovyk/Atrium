import { describe, expect, test } from 'vitest'
import {
  BACKLOG_STATUS,
  DONE_STATUS,
  IN_PROGRESS_STATUS,
  STATUSES,
  TODO_STATUS,
} from '../../testing'
import { getDefaultStatusId } from './get-default-status-id'

describe('getDefaultStatusId', () => {
  test('chooses the first status that is not started, not the first one of the project', () => {
    expect(getDefaultStatusId(STATUSES)).toBe(TODO_STATUS.id)
  })

  test('falls back to the first status when none is a not-started one', () => {
    expect(getDefaultStatusId([IN_PROGRESS_STATUS, DONE_STATUS])).toBe(
      IN_PROGRESS_STATUS.id,
    )
    expect(getDefaultStatusId([BACKLOG_STATUS])).toBe(BACKLOG_STATUS.id)
  })

  test('is empty without statuses', () => {
    expect(getDefaultStatusId([])).toBe('')
  })
})
