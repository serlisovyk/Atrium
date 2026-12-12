import { afterEach, describe, expect, test, vi } from 'vitest'
import { getToday } from './get-today'

describe('getToday', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  test.each([
    ['just after local midnight', new Date(2026, 11, 14, 0, 30)],
    ['at noon', new Date(2026, 11, 14, 12)],
    ['just before local midnight', new Date(2026, 11, 14, 23, 30)],
  ])('is the local day %s', (_name, now) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now)

    expect(getToday()).toBe('2026-12-14')
  })
})
