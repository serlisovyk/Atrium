import { UnauthorizedException } from '@nestjs/common'
import { describe, expect, test } from 'vitest'
import { getCurrentUser } from '@modules/identity/auth/auth.utils'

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
