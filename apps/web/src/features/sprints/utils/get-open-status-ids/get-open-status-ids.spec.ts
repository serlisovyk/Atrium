import { describe, expect, test } from 'vitest'
import {
  BACKLOG_STATUS,
  DONE_STATUS,
  IN_PROGRESS_STATUS,
  STATUSES,
  TODO_STATUS,
} from '@features/tasks/testing'
import { getOpenStatusIds } from './get-open-status-ids'

describe('getOpenStatusIds', () => {
  test('keeps the statuses of the backlog, unstarted and started categories', () => {
    expect(getOpenStatusIds(STATUSES)).toEqual([
      BACKLOG_STATUS.id,
      TODO_STATUS.id,
      IN_PROGRESS_STATUS.id,
    ])
  })

  test('leaves out the done status', () => {
    expect(getOpenStatusIds([DONE_STATUS])).toEqual([])
  })
})
