import { describe, expect, test } from 'vitest'
import { getCustomPeriod } from './get-custom-period'

describe('getCustomPeriod', () => {
  test('is the pair of days of the address', () => {
    expect(getCustomPeriod({ from: '2026-12-01', to: '2026-12-31' })).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    })
  })

  test('is nothing without both days', () => {
    expect(getCustomPeriod({})).toBeNull()
    expect(getCustomPeriod({ from: '2026-12-01' })).toBeNull()
    expect(getCustomPeriod({ to: '2026-12-01' })).toBeNull()
  })
})
