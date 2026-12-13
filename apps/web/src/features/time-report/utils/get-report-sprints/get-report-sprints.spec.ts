import { describe, expect, test } from 'vitest'
import {
  ACTIVE_SPRINT,
  COMPLETED_SPRINT,
  FIRST_SPRINT,
} from '@features/sprints/testing'
import { getReportSprints } from './get-report-sprints'

describe('getReportSprints', () => {
  test('keeps the active and the completed sprints, the highest number first', () => {
    const sprints = [FIRST_SPRINT, COMPLETED_SPRINT, ACTIVE_SPRINT]

    expect(getReportSprints(sprints)).toEqual([COMPLETED_SPRINT, ACTIVE_SPRINT])
  })

  test('is empty when every sprint is planned or there is none', () => {
    expect(getReportSprints([FIRST_SPRINT])).toEqual([])
    expect(getReportSprints([])).toEqual([])
  })
})
