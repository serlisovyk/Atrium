import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import { ACCESS_TOKEN_EXPIRY } from '../../constants'
import type { AccessTokenFormValues } from '../../types'
import { toAccessTokenRequest } from './to-access-token-request'

const NOW = new Date('2026-12-21T10:00:00.000Z')

const VALUES: AccessTokenFormValues = {
  name: 'Claude Desktop',
  scopes: [ACCESS_TOKEN_SCOPE.TASKS_READ],
  expiry: ACCESS_TOKEN_EXPIRY.NONE,
  expiresOn: '',
}

describe('toAccessTokenRequest', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })

  afterEach(() => vi.useRealTimers())

  test('keeps the name and the scopes', () => {
    expect(toAccessTokenRequest(VALUES)).toEqual({
      name: 'Claude Desktop',
      scopes: [ACCESS_TOKEN_SCOPE.TASKS_READ],
      expiresAt: null,
    })
  })

  test('sends no expiry for a token without a term', () => {
    expect(toAccessTokenRequest(VALUES).expiresAt).toBeNull()
  })

  test.each([
    [ACCESS_TOKEN_EXPIRY.DAYS_30, '2027-01-20T10:00:00.000Z'],
    [ACCESS_TOKEN_EXPIRY.DAYS_90, '2027-03-21T10:00:00.000Z'],
  ])('counts a %s preset from now', (expiry, expiresAt) => {
    expect(toAccessTokenRequest({ ...VALUES, expiry }).expiresAt).toBe(expiresAt)
  })

  test('ends a custom date at the last millisecond of that day in the local time', () => {
    const { expiresAt } = toAccessTokenRequest({
      ...VALUES,
      expiry: ACCESS_TOKEN_EXPIRY.CUSTOM,
      expiresOn: '2027-02-03',
    })

    expect(expiresAt).toBe(new Date(2027, 1, 3, 23, 59, 59, 999).toISOString())
  })
})
