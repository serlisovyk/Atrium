import { describe, expect, test } from 'vitest'
import { STATUS_CATEGORY } from '@atrium/shared'
import { toUpdateClosedAt } from '@modules/tracker/tasks/tasks-write.utils'
import { UNKNOWN_ID } from '@tests/support/constants'

const STATUS_ID = UNKNOWN_ID

describe('toUpdateClosedAt', () => {
  const NOW = new Date('2026-12-11T12:00:00.000Z')

  const CLOSED_BY_OTHER = new Date('2026-12-11T11:59:00.000Z')

  const staleTask = { closedAt: null }

  const prior = { closedAt: CLOSED_BY_OTHER }

  test('keeps the time another request closed the task at, not the stale one read before the transaction', () => {
    expect(toUpdateClosedAt(STATUS_ID, STATUS_CATEGORY.DONE, prior, NOW)).toBe(
      CLOSED_BY_OTHER,
    )
    expect(toUpdateClosedAt(STATUS_ID, STATUS_CATEGORY.DONE, staleTask, NOW)).toBe(
      NOW,
    )
  })

  test('opens a closed task again when the new status is open', () => {
    expect(
      toUpdateClosedAt(STATUS_ID, STATUS_CATEGORY.STARTED, prior, NOW),
    ).toBeNull()
  })

  test('leaves the column alone when the request has no status', () => {
    expect(
      toUpdateClosedAt(undefined, STATUS_CATEGORY.DONE, prior, NOW),
    ).toBeUndefined()
  })
})
