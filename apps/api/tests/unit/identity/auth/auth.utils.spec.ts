import { UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { describe, expect, test } from 'vitest'
import {
  getCurrentUser,
  readAccessToken,
  toBearerToken,
  toLoginEmailKey,
} from '@modules/identity/auth/auth.utils'
import { MS_PER_SECOND } from '@shared/constants'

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

describe('readAccessToken', () => {
  const jwtService = new JwtService({ secret: 'a-secret-of-the-test' })

  const claims = {
    sub: '0194f5a0-7c1e-7d3a-9a55-3f6d3d0a1b11',
    sid: '0194f5a0-7c1e-7d3a-9a55-3f6d3d0a1b22',
  }

  test('answers the user and the expiry in milliseconds', async () => {
    const token = jwtService.sign(claims, { expiresIn: 60 })

    const { exp } = jwtService.decode<{ exp: number }>(token)

    expect(await readAccessToken(jwtService, token)).toEqual({
      user: { id: claims.sub, sessionId: claims.sid },
      expiresAt: exp * MS_PER_SECOND,
    })
  })

  test('counts a token without expiry as expired', async () => {
    const token = jwtService.sign(claims)

    expect((await readAccessToken(jwtService, token)).expiresAt).toBe(0)
  })

  test('answers 401 for a token of another signature', async () => {
    const token = new JwtService({ secret: 'another' }).sign(claims)

    await expect(readAccessToken(jwtService, token)).rejects.toThrow(
      UnauthorizedException,
    )
  })
})
