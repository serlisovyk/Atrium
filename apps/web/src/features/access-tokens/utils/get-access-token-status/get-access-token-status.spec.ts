import { describe, expect, test } from 'vitest'
import { ACCESS_TOKEN_FIXTURE } from '../../testing'
import { getAccessTokenStatus } from './get-access-token-status'

const NOW = new Date('2026-12-21T10:00:00.000Z')

describe('getAccessTokenStatus', () => {
  test('is active without an expiry', () => {
    expect(getAccessTokenStatus(ACCESS_TOKEN_FIXTURE, NOW)).toBe('active')
  })

  test('is active before the expiry', () => {
    const token = { ...ACCESS_TOKEN_FIXTURE, expiresAt: '2026-12-21T10:00:00.001Z' }

    expect(getAccessTokenStatus(token, NOW)).toBe('active')
  })

  test('is expired from the expiry on', () => {
    const token = { ...ACCESS_TOKEN_FIXTURE, expiresAt: '2026-12-21T10:00:00.000Z' }

    expect(getAccessTokenStatus(token, NOW)).toBe('expired')
  })

  test('is revoked once revoked, whatever the expiry says', () => {
    const token = {
      ...ACCESS_TOKEN_FIXTURE,
      expiresAt: '2026-12-01T10:00:00.000Z',
      revokedAt: '2026-12-02T10:00:00.000Z',
    }

    expect(getAccessTokenStatus(token, NOW)).toBe('revoked')
  })
})
