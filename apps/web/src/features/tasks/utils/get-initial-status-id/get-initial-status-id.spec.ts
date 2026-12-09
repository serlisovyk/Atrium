import { describe, expect, test } from 'vitest'
import { IN_PROGRESS_STATUS, STATUSES, TODO_STATUS } from '../../testing'
import { getInitialStatusId } from './get-initial-status-id'

describe('getInitialStatusId', () => {
  test('takes the preset status of a column', () => {
    expect(getInitialStatusId(STATUSES, IN_PROGRESS_STATUS.id)).toBe(
      IN_PROGRESS_STATUS.id,
    )
  })

  test('falls back to the default status without a preset', () => {
    expect(getInitialStatusId(STATUSES, null)).toBe(TODO_STATUS.id)
  })

  test('falls back to the default status for a status the project does not have', () => {
    expect(
      getInitialStatusId(STATUSES, 'c0000000-0000-4000-8000-000000000009'),
    ).toBe(TODO_STATUS.id)
  })
})
