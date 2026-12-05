import { describe, expect, test } from 'vitest'
import { generateToken, hashToken } from '@shared/utils'

const BASE64URL_TOKEN_OF_32_BYTES = /^[A-Za-z0-9_-]{43}$/

const SHA256_HEX = /^[0-9a-f]{64}$/

describe('generateToken', () => {
  test('answers 32 random bytes in base64url', () => {
    expect(generateToken()).toMatch(BASE64URL_TOKEN_OF_32_BYTES)
  })

  test('answers a different token every time', () => {
    const tokens = Array.from({ length: 100 }, generateToken)

    expect(new Set(tokens).size).toBe(tokens.length)
  })
})

describe('hashToken', () => {
  test('answers the SHA-256 of the token in hex', () => {
    expect(hashToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })

  test('answers the same hash for the same token and another for another token', () => {
    const token = generateToken()

    expect(hashToken(token)).toBe(hashToken(token))
    expect(hashToken(token)).toMatch(SHA256_HEX)
    expect(hashToken(token)).not.toBe(hashToken(generateToken()))
  })
})
