import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  ACCESS_TOKEN_NAME_MAX_LENGTH,
  ACCESS_TOKEN_PREFIX,
  AUDIT_EVENT_TYPE,
  createAccessTokenResponseSchema,
  errorResponseSchema,
} from '@atrium/shared'
import { hashToken } from '@shared/utils'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addUser } from '@tests/support/seed/users'

let app: INestApplication
let api: ApiClient

const REQUEST = {
  name: 'Claude Desktop',
  scopes: ['tasks:read', 'projects:read'],
  expiresAt: null,
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/account/access-tokens', () => {
  function create(userId: string, body: object = REQUEST) {
    return api.as(userId).post(API_ROUTES.account.accessTokens(), body)
  }

  test('answers 201 with the secret and the item, and keeps only the hash', async () => {
    const user = addUser('Ada')

    const response = await create(user.id)

    const { token, accessToken } = createAccessTokenResponseSchema.parse(
      response.body,
    )

    expect(response.status).toBe(201)
    expect(token.startsWith(ACCESS_TOKEN_PREFIX)).toBe(true)
    expect(accessToken).toMatchObject({
      name: REQUEST.name,
      scopes: REQUEST.scopes,
      expiresAt: null,
      lastUsedAt: null,
      revokedAt: null,
      prefix: token.slice(0, accessToken.prefix.length),
    })
    expect(db.accessTokens).toHaveLength(1)
    expect(db.accessTokens[0]).toMatchObject({
      userId: user.id,
      tokenHash: hashToken(token),
    })
    expect(JSON.stringify(db.accessTokens)).not.toContain(token)
  })

  test('shows the secret only in the answer to the creation', async () => {
    const user = addUser('Ada')

    const { body } = await create(user.id)

    const { token } = createAccessTokenResponseSchema.parse(body)

    const list = await api.as(user.id).get(API_ROUTES.account.accessTokens())

    expect(JSON.stringify(list.body)).not.toContain(token)
    expect(JSON.stringify(list.body)).not.toContain(hashToken(token))
  })

  test('gives two tokens two different secrets', async () => {
    const user = addUser('Ada')

    const first = await create(user.id)
    const second = await create(user.id)

    expect(first.body.token).not.toBe(second.body.token)
  })

  test('keeps a future expiry', async () => {
    const user = addUser('Ada')

    const expiresAt = new Date(Date.now() + 3_600_000).toISOString()

    const response = await create(user.id, { ...REQUEST, expiresAt })

    expect(response.status).toBe(201)
    expect(response.body.accessToken.expiresAt).toBe(expiresAt)
  })

  test('records an audit event of the account in the same change', async () => {
    const user = addUser('Ada')

    await create(user.id)

    expect(db.auditEvents).toEqual([
      expect.objectContaining({
        type: AUDIT_EVENT_TYPE.ACCESS_TOKEN_CREATED,
        actorId: user.id,
        workspaceId: null,
        details: { name: REQUEST.name },
      }),
    ])
  })

  test.each([
    ['an empty name', { ...REQUEST, name: '' }, 'name'],
    [
      'a long name',
      { ...REQUEST, name: 'a'.repeat(ACCESS_TOKEN_NAME_MAX_LENGTH + 1) },
      'name',
    ],
    ['no scopes', { ...REQUEST, scopes: [] }, 'scopes'],
    ['an unknown scope', { ...REQUEST, scopes: ['users:write'] }, 'scopes.0'],
    [
      'a repeated scope',
      { ...REQUEST, scopes: ['tasks:read', 'tasks:read'] },
      'scopes',
    ],
    [
      'an expiry in the past',
      { ...REQUEST, expiresAt: new Date(Date.now() - 1000).toISOString() },
      'expiresAt',
    ],
    ['an expiry that is not a date', { ...REQUEST, expiresAt: 'soon' }, 'expiresAt'],
    ['no expiry field', { name: 'x', scopes: ['tasks:read'] }, 'expiresAt'],
  ])('answers 400 for %s and saves nothing', async (_label, body, field) => {
    const user = addUser('Ada')

    const response = await create(user.id, body)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(
      Object.keys(errorResponseSchema.parse(response.body).error.details ?? {}),
    ).toContain(field)
    expect(db.accessTokens).toEqual([])
    expect(db.auditEvents).toEqual([])
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.post(
      API_ROUTES.account.accessTokens(),
      REQUEST,
    )

    expect(response.status).toBe(401)
    expect(db.accessTokens).toEqual([])
  })
})
