import type { Sprint } from '@atrium/shared'
import { describe, expect, test } from 'vitest'
import {
  ACTIVE_SPRINT,
  COMPLETED_SPRINT,
  FIRST_SPRINT,
} from '@features/sprints/testing'
import { resolveTimeReportScope } from './resolve-time-report-scope'

const OLDER_COMPLETED: Sprint = {
  ...COMPLETED_SPRINT,
  id: 'd0000000-0000-4000-8000-000000000005',
  number: 2,
}

const SPRINTS: readonly Sprint[] = [COMPLETED_SPRINT, ACTIVE_SPRINT, OLDER_COMPLETED]

describe('resolveTimeReportScope', () => {
  test('takes the active sprint by default', () => {
    expect(resolveTimeReportScope({}, SPRINTS)).toBe(ACTIVE_SPRINT)
  })

  test('takes the completed sprint with the highest number without an active one', () => {
    expect(resolveTimeReportScope({}, [OLDER_COMPLETED, COMPLETED_SPRINT])).toBe(
      COMPLETED_SPRINT,
    )
  })

  test('takes the sprint of the address', () => {
    expect(resolveTimeReportScope({ sprint: OLDER_COMPLETED.id }, SPRINTS)).toBe(
      OLDER_COMPLETED,
    )
  })

  test('falls back to the default for an unknown or planned sprint', () => {
    expect(resolveTimeReportScope({ sprint: FIRST_SPRINT.id }, SPRINTS)).toBe(
      ACTIVE_SPRINT,
    )
    expect(resolveTimeReportScope({ sprint: 'active' }, SPRINTS)).toBe(ACTIVE_SPRINT)
  })

  test('has no sprint for none, for a period of the address or for no sprints', () => {
    expect(resolveTimeReportScope({ sprint: 'none' }, SPRINTS)).toBeNull()
    expect(
      resolveTimeReportScope({ from: '2026-12-01', to: '2026-12-02' }, SPRINTS),
    ).toBeNull()
    expect(resolveTimeReportScope({}, [])).toBeNull()
    expect(resolveTimeReportScope({}, [FIRST_SPRINT])).toBeNull()
  })
})
