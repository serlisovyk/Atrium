import { describe, expect, test } from 'vitest'
import { MS_PER_DAY } from '@shared/constants'
import { getDaysUntilPurge } from './get-days-until-purge'

const PURGE_AT = '2027-01-14T10:00:00.000Z'

const PURGE_TIME = Date.parse(PURGE_AT)

describe('getDaysUntilPurge', () => {
  test('counts the whole days to the purge', () => {
    expect(getDaysUntilPurge(PURGE_AT, PURGE_TIME - 5 * MS_PER_DAY)).toBe(5)
  })

  test('rounds a started day up, so a task deleted just now has the whole term left', () => {
    expect(getDaysUntilPurge(PURGE_AT, PURGE_TIME - 30 * MS_PER_DAY + 1000)).toBe(30)
    expect(getDaysUntilPurge(PURGE_AT, PURGE_TIME - MS_PER_DAY - 1000)).toBe(2)
    expect(getDaysUntilPurge(PURGE_AT, PURGE_TIME - 1000)).toBe(1)
  })

  test('is zero once the term has passed and the nightly job has not run yet', () => {
    expect(getDaysUntilPurge(PURGE_AT, PURGE_TIME)).toBe(0)
    expect(getDaysUntilPurge(PURGE_AT, PURGE_TIME + 3 * MS_PER_DAY)).toBe(0)
  })
})
