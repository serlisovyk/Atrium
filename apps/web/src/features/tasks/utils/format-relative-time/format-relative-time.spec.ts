import { describe, expect, test } from 'vitest'
import { formatRelativeTime } from './format-relative-time'

const NOW = Date.parse('2026-12-09T12:00:00.000Z')

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

function ago(milliseconds: number) {
  return new Date(NOW - milliseconds).toISOString()
}

describe('formatRelativeTime', () => {
  test.each([
    ['under a minute', 30_000, 'зараз'],
    ['minutes', 5 * MINUTE, '5 хв тому'],
    ['hours', 2 * HOUR, '2 год тому'],
    ['yesterday', DAY, 'учора'],
    ['days', 3 * DAY, '3 дн. тому'],
    ['months', 65 * DAY, '2 міс. тому'],
    ['years', 800 * DAY, '2 р. тому'],
  ])('writes %s in Ukrainian', (_name, elapsed, expected) => {
    expect(formatRelativeTime(ago(elapsed), 'uk', NOW)).toBe(expected)
  })

  test('writes the time in English', () => {
    expect(formatRelativeTime(ago(2 * HOUR), 'en', NOW)).toBe('2 hr. ago')
    expect(formatRelativeTime(ago(10_000), 'en', NOW)).toBe('now')
  })

  test('treats a moment ahead of the clock as now', () => {
    expect(formatRelativeTime(ago(-5 * MINUTE), 'uk', NOW)).toBe('зараз')
  })
})
