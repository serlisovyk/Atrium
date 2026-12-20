import { UnauthorizedException } from '@nestjs/common'
import { describe, expect, test } from 'vitest'
import {
  getCurrentUser,
  toBearerToken,
  toLoginEmailKey,
} from '@modules/identity/auth/auth.utils'

describe('getCurrentUser', () => {
  test('answers the user the guard put on the request', () => {
    const user = {
      id: '0194f5a0-7c1e-7d3a-9a55-3f6d3d0a1b11',
      sessionId: '0194f5a0-7c1e-7d3a-9a55-3f6d3d0a1b22',
    }

    expect(getCurrentUser({ headers: {}, user })).toBe(user)
  })

  test('answers 401 when the guard put no user on the request', () => {
    expect(() => getCurrentUser({ headers: {} })).toThrow(UnauthorizedException)
  })
})

describe('toBearerToken', () => {
  test('takes the token of a Bearer header, case aside', () => {
    expect(toBearerToken('Bearer abc.def')).toBe('abc.def')
    expect(toBearerToken('bearer abc')).toBe('abc')
  })

  test.each([
    ['no header', undefined],
    ['a repeated header', ['Bearer a', 'Bearer b']],
    ['another scheme', 'Basic abc'],
    ['no token', 'Bearer '],
  ])('is nothing for %s', (_label, authorization) => {
    expect(toBearerToken(authorization)).toBeUndefined()
  })
})

describe('toLoginEmailKey', () => {
  test('prefixes the email with the login key', () => {
    expect(toLoginEmailKey('ada@example.com')).toBe('login-email:ada@example.com')
  })
})
