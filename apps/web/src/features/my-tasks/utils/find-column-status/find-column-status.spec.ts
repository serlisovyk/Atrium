import { describe, expect, test } from 'vitest'
import type { Status } from '@atrium/shared'
import {
  BACKLOG_STATUS,
  DONE_STATUS,
  IN_PROGRESS_STATUS,
  STATUSES,
  TODO_STATUS,
} from '@features/tasks/testing'
import { findColumnStatus } from './find-column-status'

const REVIEW_STATUS: Status = {
  ...IN_PROGRESS_STATUS,
  id: 'a0000000-0000-4000-8000-000000000010',
  name: 'Review',
}

const CANCELED_STATUS: Status = {
  ...DONE_STATUS,
  id: 'a0000000-0000-4000-8000-000000000011',
  name: 'Canceled',
  category: 'canceled',
}

describe('findColumnStatus', () => {
  test('takes the status of the category', () => {
    expect(findColumnStatus(STATUSES, ['unstarted'])).toBe(TODO_STATUS)
    expect(findColumnStatus(STATUSES, ['backlog'])).toBe(BACKLOG_STATUS)
  })

  test('takes the first one by rank when there are several', () => {
    const statuses = [TODO_STATUS, REVIEW_STATUS, IN_PROGRESS_STATUS, DONE_STATUS]

    expect(findColumnStatus(statuses, ['started'])).toBe(REVIEW_STATUS)
  })

  test('prefers the first category of the column, whatever the rank', () => {
    const statuses = [CANCELED_STATUS, DONE_STATUS]

    expect(findColumnStatus(statuses, ['done', 'canceled'])).toBe(DONE_STATUS)
  })

  test('falls back to the next category of the column', () => {
    expect(
      findColumnStatus([TODO_STATUS, CANCELED_STATUS], ['done', 'canceled']),
    ).toBe(CANCELED_STATUS)
  })

  test('finds nothing when the project has no status of the category', () => {
    expect(
      findColumnStatus([BACKLOG_STATUS, DONE_STATUS], ['started']),
    ).toBeUndefined()
    expect(findColumnStatus([], ['started'])).toBeUndefined()
  })
})
