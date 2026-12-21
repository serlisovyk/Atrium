import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  accessTokensResponseSchema,
  AUDIT_EVENT_TYPE,
  createAccessTokenResponseSchema,
  LIST_PAGE_SIZE_DEFAULT,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addUser } from '@tests/support/seed/users'

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

async function createToken(userId: string, name: string) {
  const response = await api.as(userId).post(API_ROUTES.account.accessTokens(), {
    name,
    scopes: ['tasks:read'],
    expiresAt: null,
  })

  return createAccessTokenResponseSchema.parse(response.body).accessToken
}

describe('GET /api/v1/account/access-tokens', () => {
  function list(userId: string, query = '') {
    return api.as(userId).get(`${API_ROUTES.account.accessTokens()}${query}`)
  }

  test('lists the own tokens, newest first, with the revoked ones', async () => {
    const user = addUser('Ada')

    const first = await createToken(user.id, 'first')
    const second = await createToken(user.id, 'second')

    await api.as(user.id).delete(API_ROUTES.account.accessTokens(first.id))

    const response = await list(user.id)

    const page = accessTokensResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(page.accessTokens.map(({ name }) => name)).toEqual(['second', 'first'])
    expect(page.accessTokens[1]?.revokedAt).not.toBeNull()
    expect(page.accessTokens[0]?.id).toBe(second.id)
    expect(page).toMatchObject({
      total: 2,
      page: 1,
      pageSize: LIST_PAGE_SIZE_DEFAULT,
    })
  })

  test('is empty for a user without tokens', async () => {
    const user = addUser('Ada')

    const response = await list(user.id)

    expect(response.body).toEqual({
      accessTokens: [],
      total: 0,
      page: 1,
      pageSize: LIST_PAGE_SIZE_DEFAULT,
    })
  })

  test('pages the list', async () => {
    const user = addUser('Ada')

    await createToken(user.id, 'first')
    await createToken(user.id, 'second')

    const response = await list(user.id, '?page=2&pageSize=1')

    expect(response.body.total).toBe(2)
    expect(
      response.body.accessTokens.map(({ name }: { name: string }) => name),
    ).toEqual(['first'])
  })

  test('shows nothing of another user', async () => {
    const owner = addUser('Ada')
    const stranger = addUser('Grace')

    await createToken(owner.id, 'private')

    const response = await list(stranger.id)

    expect(response.body.accessTokens).toEqual([])
    expect(response.body.total).toBe(0)
  })

  test('answers 400 for a page below 1', async () => {
    const user = addUser('Ada')

    const response = await list(user.id, '?page=0')

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.get(API_ROUTES.account.accessTokens())

    expect(response.status).toBe(401)
  })
})

describe('DELETE /api/v1/account/access-tokens/:id', () => {
  function revoke(userId: string, id: string) {
    return api.as(userId).delete(API_ROUTES.account.accessTokens(id))
  }

  test('answers 204, marks the token revoked and records the event', async () => {
    const user = addUser('Ada')

    const token = await createToken(user.id, 'Cursor')

    db.auditEvents.length = 0

    const response = await revoke(user.id, token.id)

    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect(db.accessTokens[0]?.revokedAt).toBeInstanceOf(Date)
    expect(db.auditEvents).toEqual([
      expect.objectContaining({
        type: AUDIT_EVENT_TYPE.ACCESS_TOKEN_REVOKED,
        actorId: user.id,
        workspaceId: null,
        details: { name: 'Cursor' },
      }),
    ])
  })

  test('answers 204 again for a revoked token and writes nothing more', async () => {
    const user = addUser('Ada')

    const token = await createToken(user.id, 'Cursor')

    await revoke(user.id, token.id)

    const revokedAt = db.accessTokens[0]?.revokedAt

    const again = await revoke(user.id, token.id)

    expect(again.status).toBe(204)
    expect(db.accessTokens[0]?.revokedAt).toBe(revokedAt)
    expect(db.auditEvents).toHaveLength(2)
  })

  test('answers 404 for the token of another user and leaves it working', async () => {
    const owner = addUser('Ada')
    const stranger = addUser('Grace')

    const token = await createToken(owner.id, 'private')

    const response = await revoke(stranger.id, token.id)

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
    expect(db.accessTokens[0]?.revokedAt).toBeNull()
  })

  test('answers 404 for an unknown id', async () => {
    const user = addUser('Ada')

    const response = await revoke(user.id, UNKNOWN_ID)

    expect(response.status).toBe(404)
  })

  test('answers 400 for an id that is not a uuid', async () => {
    const user = addUser('Ada')

    const response = await revoke(user.id, 'abc')

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.delete(
      API_ROUTES.account.accessTokens(UNKNOWN_ID),
    )

    expect(response.status).toBe(401)
  })
})
