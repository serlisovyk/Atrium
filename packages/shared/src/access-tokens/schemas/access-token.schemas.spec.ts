import { describe, expect, test } from 'vitest'
import { ACCESS_TOKEN_NAME_MAX_LENGTH, ACCESS_TOKEN_SCOPE } from '../constants'
import {
  accessTokenParamsSchema,
  accessTokenSchema,
  accessTokensResponseSchema,
  createAccessTokenRequestSchema,
  createAccessTokenResponseSchema,
} from './access-token.schemas'

const FUTURE = new Date(Date.now() + 86_400_000).toISOString()

const PAST = new Date(Date.now() - 86_400_000).toISOString()

const ITEM = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  name: 'Claude Desktop',
  prefix: 'atr_k3Yq_9-Z',
  scopes: ['tasks:read'],
  expiresAt: null,
  lastUsedAt: null,
  revokedAt: null,
  createdAt: '2026-12-21T10:00:00.000Z',
}

describe('ACCESS_TOKEN_SCOPE', () => {
  test('holds a read and a write scope of five areas', () => {
    expect(Object.values(ACCESS_TOKEN_SCOPE).sort()).toEqual(
      ['account', 'workspaces', 'members', 'projects', 'tasks']
        .flatMap((area) => [`${area}:read`, `${area}:write`])
        .sort(),
    )
  })
})

describe('createAccessTokenRequestSchema', () => {
  test('accepts a name, scopes and a future expiry', () => {
    const request = {
      name: 'Cursor',
      scopes: ['tasks:read', 'tasks:write'],
      expiresAt: FUTURE,
    }

    expect(createAccessTokenRequestSchema.parse(request)).toEqual(request)
  })

  test('accepts a token without an expiry', () => {
    const request = { name: 'Cursor', scopes: ['account:read'], expiresAt: null }

    expect(createAccessTokenRequestSchema.parse(request)).toEqual(request)
  })

  test('trims the name', () => {
    const parsed = createAccessTokenRequestSchema.parse({
      name: '  Cursor  ',
      scopes: ['account:read'],
      expiresAt: null,
    })

    expect(parsed.name).toBe('Cursor')
  })

  test('accepts a name of the longest length', () => {
    const name = 'a'.repeat(ACCESS_TOKEN_NAME_MAX_LENGTH)

    const request = { name, scopes: ['account:read'], expiresAt: null }

    expect(createAccessTokenRequestSchema.safeParse(request).success).toBe(true)
  })

  test.each([
    ['an empty name', { name: '', scopes: ['tasks:read'], expiresAt: null }],
    ['a blank name', { name: '   ', scopes: ['tasks:read'], expiresAt: null }],
    [
      'a long name',
      {
        name: 'a'.repeat(ACCESS_TOKEN_NAME_MAX_LENGTH + 1),
        scopes: ['tasks:read'],
        expiresAt: null,
      },
    ],
    ['no scopes', { name: 'x', scopes: [], expiresAt: null }],
    ['a missing scopes', { name: 'x', expiresAt: null }],
    ['an unknown scope', { name: 'x', scopes: ['admin:write'], expiresAt: null }],
    [
      'a repeated scope',
      { name: 'x', scopes: ['tasks:read', 'tasks:read'], expiresAt: null },
    ],
    [
      'an expiry in the past',
      { name: 'x', scopes: ['tasks:read'], expiresAt: PAST },
    ],
    [
      'an expiry that is not a date',
      { name: 'x', scopes: ['tasks:read'], expiresAt: 'tomorrow' },
    ],
    ['a missing expiry', { name: 'x', scopes: ['tasks:read'] }],
  ])('rejects %s', (_label, request) => {
    expect(createAccessTokenRequestSchema.safeParse(request).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = createAccessTokenRequestSchema.parse({
      name: 'x',
      scopes: ['tasks:read'],
      expiresAt: null,
      userId: 'someone',
      tokenHash: 'abc',
    })

    expect(Object.keys(parsed).sort()).toEqual(['expiresAt', 'name', 'scopes'])
  })
})

describe('accessTokenSchema', () => {
  test('accepts a token item', () => {
    expect(accessTokenSchema.parse(ITEM)).toEqual(ITEM)
  })

  test('leaves the secret and the hash out', () => {
    const parsed = accessTokenSchema.parse({
      ...ITEM,
      token: 'atr_secret',
      tokenHash: 'abc',
    })

    expect(parsed).toEqual(ITEM)
  })

  test('rejects an unknown scope', () => {
    expect(accessTokenSchema.safeParse({ ...ITEM, scopes: ['x:y'] }).success).toBe(
      false,
    )
  })
})

describe('createAccessTokenResponseSchema', () => {
  test('accepts the secret with the item', () => {
    const response = { token: 'atr_secret', accessToken: ITEM }

    expect(createAccessTokenResponseSchema.parse(response)).toEqual(response)
  })

  test('rejects an empty secret', () => {
    const response = { token: '', accessToken: ITEM }

    expect(createAccessTokenResponseSchema.safeParse(response).success).toBe(false)
  })
})

describe('accessTokensResponseSchema', () => {
  test('accepts a page of items', () => {
    const response = { accessTokens: [ITEM], total: 1, page: 1, pageSize: 50 }

    expect(accessTokensResponseSchema.parse(response)).toEqual(response)
  })
})

describe('accessTokenParamsSchema', () => {
  test('accepts a uuid and rejects anything else', () => {
    expect(accessTokenParamsSchema.safeParse({ id: ITEM.id }).success).toBe(true)
    expect(accessTokenParamsSchema.safeParse({ id: 'abc' }).success).toBe(false)
    expect(accessTokenParamsSchema.safeParse({}).success).toBe(false)
  })
})
