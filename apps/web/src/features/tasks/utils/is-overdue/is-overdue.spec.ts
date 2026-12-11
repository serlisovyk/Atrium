import { describe, expect, test } from 'vitest'
import { isOverdue } from './is-overdue'

const NOW = new Date(2026, 11, 9, 23, 30)

describe('isOverdue', () => {
  test('is true for a past day of an open task', () => {
    expect(isOverdue('2026-12-08', null, NOW)).toBe(true)
  })

  test('is false today, even late in the evening', () => {
    expect(isOverdue('2026-12-09', null, NOW)).toBe(false)
  })

  test('is false for a day to come', () => {
    expect(isOverdue('2026-12-10', null, NOW)).toBe(false)
  })

  test('is false for a task with no deadline', () => {
    expect(isOverdue(null, null, NOW)).toBe(false)
  })

  test('is false for a closed task', () => {
    expect(isOverdue('2026-01-01', '2026-02-01T10:00:00.000Z', NOW)).toBe(false)
  })

  test('compares across months and years', () => {
    expect(isOverdue('2025-12-31', null, new Date(2026, 0, 1))).toBe(true)
    expect(isOverdue('2026-01-02', null, new Date(2026, 0, 1))).toBe(false)
  })
})
