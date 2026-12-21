import type { INestApplication } from '@nestjs/common'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest'
import { createAccessTokenResponseSchema } from '@atrium/shared'
import { MS_PER_DAY } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addUser, banUser } from '@tests/support/seed/users'

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

afterEach(() => vi.useRealTimers())

async function createToken(userId: string, expiresAt: string | null = null) {
  const response = await api.as(userId).post(API_ROUTES.account.accessTokens(), {
    name: 'Claude',
    scopes: ['account:read'],
    expiresAt,
  })

  return createAccessTokenResponseSchema.parse(response.body)
}

describe('POST /api/v1/mcp', () => {
  test('answers 401 with a challenge to a request without a token', async () => {
    const response = await api.anonymous.post(API_ROUTES.mcp, {})

    expect(response.status).toBe(401)
    expect(response.headers['www-authenticate']).toContain('Bearer')
    expect(response.headers['www-authenticate']).toContain('resource_metadata')
  })

  test('answers 401 to the JWT of a login session', async () => {
    const user = addUser('Ada')

    const response = await api.as(user.id).post(API_ROUTES.mcp, {})

    expect(response.status).toBe(401)
  })

  test('answers 401 to a token that does not exist', async () => {
    const response = await api.withToken('atr_unknown').post(API_ROUTES.mcp, {})

    expect(response.status).toBe(401)
  })

  test('answers 401 to a revoked token', async () => {
    const user = addUser('Ada')

    const { token, accessToken } = await createToken(user.id)

    await api.as(user.id).delete(API_ROUTES.account.accessTokens(accessToken.id))

    const response = await api.withToken(token).post(API_ROUTES.mcp, {})

    expect(response.status).toBe(401)
  })

  test('answers 401 to an expired token', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })

    const user = addUser('Ada')

    const { token } = await createToken(
      user.id,
      new Date(Date.now() + MS_PER_DAY).toISOString(),
    )

    vi.advanceTimersByTime(MS_PER_DAY + 1)

    const response = await api.withToken(token).post(API_ROUTES.mcp, {})

    expect(response.status).toBe(401)
  })

  test('answers 401 to the token of a banned user', async () => {
    const user = addUser('Ada')

    const { token } = await createToken(user.id)

    banUser(user.email)

    const response = await api.withToken(token).post(API_ROUTES.mcp, {})

    expect(response.status).toBe(401)
  })

  test('lets a live token past the check and stamps its use', async () => {
    const user = addUser('Ada')

    const { token } = await createToken(user.id)

    const response = await api.withToken(token).post(API_ROUTES.mcp, {})

    expect(response.status).not.toBe(401)
    expect(response.status).not.toBe(403)
    expect(db.accessTokens[0]?.lastUsedAt).toBeInstanceOf(Date)
  })
})

describe('GET /.well-known/oauth-protected-resource/api/v1/mcp', () => {
  test('describes the endpoint as the resource without a token', async () => {
    const response = await api.anonymous.get(API_ROUTES.mcpResourceMetadata)

    expect(response.status).toBe(200)
    expect(response.body.resource).toBe('http://localhost:5173/api/v1/mcp')
  })
})

describe('GET /openapi.json', () => {
  test('does not list the MCP endpoint', async () => {
    const { body } = await api.anonymous.get('/openapi.json')

    expect(Object.keys(body.paths)).not.toContain(API_ROUTES.mcp)
  })
})
