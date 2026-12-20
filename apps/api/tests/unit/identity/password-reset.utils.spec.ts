import { describe, expect, test } from 'vitest'
import {
  toResetLinkExpiresAt,
  toResetUrl,
} from '@modules/identity/password-reset/password-reset.utils'

describe('toResetLinkExpiresAt', () => {
  test('is 24 hours after the creation time', () => {
    const now = new Date('2026-12-05T10:00:00.000Z')

    expect(toResetLinkExpiresAt(now).toISOString()).toBe('2026-12-06T10:00:00.000Z')
  })

  test('does not change the date it is given', () => {
    const now = new Date('2026-12-05T10:00:00.000Z')

    toResetLinkExpiresAt(now)

    expect(now.toISOString()).toBe('2026-12-05T10:00:00.000Z')
  })
})

describe('toResetUrl', () => {
  test('puts the token on the reset page of the web address', () => {
    expect(toResetUrl('https://atrium.example.com', 'abc')).toBe(
      'https://atrium.example.com/reset/abc',
    )
  })
})
