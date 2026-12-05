import { UnauthorizedException } from '@nestjs/common'
import { describe, expect, test } from 'vitest'
import {
  generateRefreshToken,
  getCurrentUser,
  hashRefreshToken,
  isOutsideReuseWindow,
} from '@modules/auth/auth.utils'

const BASE64URL_TOKEN_OF_32_BYTES = /^[A-Za-z0-9_-]{43}$/

const SHA256_HEX = /^[0-9a-f]{64}$/

describe('getCurrentUser', () => {
  test('answers the user the guard put on the request', () => {
    const user = { id: '0194f5a0-7c1e-7d3a-9a55-3f6d3d0a1b11' }

    expect(getCurrentUser({ headers: {}, user })).toBe(user)
  })

  test('answers 401 when the guard put no user on the request', () => {
    expect(() => getCurrentUser({ headers: {} })).toThrow(UnauthorizedException)
  })
})

describe('generateRefreshToken', () => {
  test('answers 32 random bytes in base64url', () => {
    expect(generateRefreshToken()).toMatch(BASE64URL_TOKEN_OF_32_BYTES)
  })

  test('answers a different token every time', () => {
    const tokens = Array.from({ length: 100 }, generateRefreshToken)

    expect(new Set(tokens).size).toBe(tokens.length)
  })
})

describe('hashRefreshToken', () => {
  test('answers the SHA-256 of the token in hex', () => {
    expect(hashRefreshToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })

  test('answers the same hash for the same token and another for another token', () => {
    const token = generateRefreshToken()

    expect(hashRefreshToken(token)).toBe(hashRefreshToken(token))
    expect(hashRefreshToken(token)).toMatch(SHA256_HEX)
    expect(hashRefreshToken(token)).not.toBe(
      hashRefreshToken(generateRefreshToken()),
    )
  })
})

describe('isOutsideReuseWindow', () => {
  const now = new Date('2026-12-05T12:00:00.000Z')

  test.each([
    [0, false],
    [9_999, false],
    [10_000, false],
    [10_001, true],
    [60_000, true],
  ])('a token rotated %i ms ago is outside the window: %s', (age, isOutside) => {
    const rotatedAt = new Date(now.getTime() - age)

    expect(isOutsideReuseWindow(rotatedAt, now)).toBe(isOutside)
  })
})
