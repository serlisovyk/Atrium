import { describe, expect, test } from 'vitest'
import { toChangedSprintDate } from '@modules/tracker/sprints/sprints.utils'

const STORED = new Date('2026-12-01')

const CHANGED = new Date('2026-12-05')

describe('toChangedSprintDate', () => {
  test('keeps the stored date when the request does not touch it', () => {
    expect(toChangedSprintDate(undefined, STORED)).toBe(STORED)
  })

  test('takes the date of the request', () => {
    expect(toChangedSprintDate(CHANGED, STORED)).toBe(CHANGED)
  })

  test('takes the clearing of the date from the request', () => {
    expect(toChangedSprintDate(null, STORED)).toBeNull()
  })
})
