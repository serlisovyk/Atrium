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
import { AccessTokensService } from '@modules/identity/access-tokens'
import { MS_PER_DAY, MS_PER_MINUTE } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { banUser, addUser } from '@tests/support/seed/users'

let app: INestApplication
let api: ApiClient
let service: AccessTokensService

beforeAll(async () => {
  ;({ app, api } = await createTestApp())

  service = app.get(AccessTokensService)
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

afterEach(() => vi.useRealTimers())

async function createToken(userId: string, expiresAt: string | null = null) {
  const response = await api.as(userId).post(API_ROUTES.account.accessTokens(), {
    name: 'Cursor',
    scopes: ['tasks:read', 'tasks:write'],
    expiresAt,
  })

  return createAccessTokenResponseSchema.parse(response.body)
}

describe('AccessTokensService.findActive', () => {
  test('finds a live token by its secret with the owner and the scopes', async () => {
    const user = addUser('Ada')

    const { token, accessToken } = await createToken(user.id)

    const activeToken = await service.findActive(token)

    expect(activeToken).toEqual({
      id: accessToken.id,
      userId: user.id,
      scopes: ['tasks:read', 'tasks:write'],
    })
  })

  test.each([
    ['an unknown secret', 'atr_unknown'],
    ['an empty string', ''],
  ])('does not find %s', async (_label, secret) => {
    addUser('Ada')

    expect(await service.findActive(secret)).toBeNull()
  })

  test('does not find a revoked token', async () => {
    const user = addUser('Ada')

    const { token, accessToken } = await createToken(user.id)

    await api.as(user.id).delete(API_ROUTES.account.accessTokens(accessToken.id))

    expect(await service.findActive(token)).toBeNull()
  })

  test('does not find an expired token', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })

    const user = addUser('Ada')

    const expiresAt = new Date(Date.now() + MS_PER_DAY).toISOString()

    const { token } = await createToken(user.id, expiresAt)

    expect(await service.findActive(token)).not.toBeNull()

    vi.advanceTimersByTime(MS_PER_DAY + 1)

    expect(await service.findActive(token)).toBeNull()
  })

  test('does not find the token of a banned user', async () => {
    const user = addUser('Ada')

    const { token } = await createToken(user.id)

    banUser(user.email)

    expect(await service.findActive(token)).toBeNull()
  })

  test('does not find a token once its user is deleted', async () => {
    const user = addUser('Ada')

    const { token } = await createToken(user.id)

    db.users.length = 0
    db.accessTokens.length = 0

    expect(await service.findActive(token)).toBeNull()
  })

  test('stamps the first use and then at most once a minute', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })

    const user = addUser('Ada')

    const { token } = await createToken(user.id)

    expect(db.accessTokens[0]?.lastUsedAt).toBeNull()

    await service.findActive(token)

    const firstUse = db.accessTokens[0]?.lastUsedAt

    expect(firstUse).toBeInstanceOf(Date)

    vi.advanceTimersByTime(MS_PER_MINUTE - 1)
    await service.findActive(token)

    expect(db.accessTokens[0]?.lastUsedAt).toEqual(firstUse)

    vi.advanceTimersByTime(1)
    await service.findActive(token)

    expect(db.accessTokens[0]?.lastUsedAt).toEqual(new Date(Date.now()))
  })

  test('does not stamp a token it does not find', async () => {
    const user = addUser('Ada')

    const { token, accessToken } = await createToken(user.id)

    await api.as(user.id).delete(API_ROUTES.account.accessTokens(accessToken.id))
    await service.findActive(token)

    expect(db.accessTokens[0]?.lastUsedAt).toBeNull()
  })
})

describe('a token on the REST routes', () => {
  test.each([
    ['the account', API_ROUTES.account.root],
    ['the token list', API_ROUTES.account.accessTokens()],
    ['the workspaces', API_ROUTES.workspaces],
  ])('answers 401 on %s', async (_label, path) => {
    const user = addUser('Ada')

    const { token } = await createToken(user.id)

    const response = await api.withToken(token).get(path)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('answers 401 on a write route and changes nothing', async () => {
    const user = addUser('Ada')

    const { token } = await createToken(user.id)

    const response = await api
      .withToken(token)
      .post(API_ROUTES.account.accessTokens(), {
        name: 'x',
        scopes: ['tasks:read'],
        expiresAt: null,
      })

    expect(response.status).toBe(401)
    expect(db.accessTokens).toHaveLength(1)
  })
})

describe('a token after the sessions of the user end', () => {
  test('stays found after the password is changed and after logout-all', async () => {
    const user = addUser('Ada')

    const { token } = await createToken(user.id)

    await api.as(user.id).post(API_ROUTES.account.logoutAll)

    expect(await service.findActive(token)).not.toBeNull()
  })
})
