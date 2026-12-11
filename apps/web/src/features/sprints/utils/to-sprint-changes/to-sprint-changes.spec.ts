import { describe, expect, test } from 'vitest'
import { FIRST_SPRINT } from '../../testing'
import { toSprintChanges } from './to-sprint-changes'

const SCHEDULED = {
  ...FIRST_SPRINT,
  goal: 'Ship',
  startDate: '2026-12-01',
  endDate: '2026-12-14',
}

describe('toSprintChanges', () => {
  test('is empty when nothing differs', () => {
    const changes = toSprintChanges(
      { goal: 'Ship', startDate: '2026-12-01', endDate: '2026-12-14' },
      SCHEDULED,
    )

    expect(changes).toEqual({})
  })

  test('holds only the fields that differ', () => {
    const changes = toSprintChanges(
      { goal: 'Ship', startDate: '2026-12-02', endDate: '2026-12-14' },
      SCHEDULED,
    )

    expect(changes).toEqual({ startDate: '2026-12-02' })
  })

  test('turns an emptied date into null and compares an empty date with null', () => {
    expect(
      toSprintChanges({ goal: 'Ship', startDate: '', endDate: '' }, SCHEDULED),
    ).toEqual({ startDate: null, endDate: null })
    expect(
      toSprintChanges({ goal: '', startDate: '', endDate: '' }, FIRST_SPRINT),
    ).toEqual({})
  })
})
