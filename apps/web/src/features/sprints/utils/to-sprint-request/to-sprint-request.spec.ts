import { describe, expect, test } from 'vitest'
import { toSprintRequest } from './to-sprint-request'

describe('toSprintRequest', () => {
  test('leaves the name out when it is empty and turns empty dates into null', () => {
    const request = toSprintRequest({
      name: '',
      goal: 'Ship',
      startDate: '',
      endDate: '',
    })

    expect(request).toEqual({ goal: 'Ship', startDate: null, endDate: null })
  })

  test('keeps the name and the dates', () => {
    const request = toSprintRequest({
      name: 'Alpha',
      goal: '',
      startDate: '2026-12-01',
      endDate: '2026-12-14',
    })

    expect(request).toEqual({
      name: 'Alpha',
      goal: '',
      startDate: '2026-12-01',
      endDate: '2026-12-14',
    })
  })
})
