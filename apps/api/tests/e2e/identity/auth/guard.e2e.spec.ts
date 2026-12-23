import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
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
import { authResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { DeletedUsersService } from '@modules/identity/auth/deleted-users'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { SESSION_ID, TEAM_SLUG, UNKNOWN_ID } from '@tests/support/constants'
import { seedWorkspace, storeInvite, TOKEN } from '@tests/support/domain/invite-link'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { fakeRedis } from '@tests/support/fakes/fake-redis'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { logInUser, registerUser } from '@tests/support/http/auth'
import { join } from '@tests/support/seed/workspaces'

const UNAUTHORIZED_BODY = {
  error: { code: 'UNAUTHORIZED', message: 'Authentication is required' },
}

let app: INestApplication
let jwtService: JwtService
let api: ApiClient
let deletedUsersService: DeletedUsersService

beforeAll(async () => {
  ;({ app, jwtService, api } = await createTestApp())
  deletedUsersService = app.get(DeletedUsersService, { strict: false })
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

afterEach(() => {
  fakeRedis.failWith(null)
  fakeRedis.flush()
  vi.restoreAllMocks()
})

async function logInAda() {
  await registerUser(api)

  const response = await logInUser(api)

  return authResponseSchema.parse(response.body)
}

function claimsOf(userId: string) {
  return { sub: userId, sid: SESSION_ID }
}

function encodePart(part: object) {
  return Buffer.from(JSON.stringify(part)).toString('base64url')
}

describe('a refused access token', () => {
  test.each([
    [
      'an expired token',
      () => jwtService.signAsync(claimsOf(UNKNOWN_ID), { expiresIn: -10 }),
    ],
    [
      'a foreign signature',
      () =>
        new JwtService({
          secret: 'another-secret-of-at-least-32-characters',
        }).signAsync(claimsOf(UNKNOWN_ID)),
    ],
    [
      'no signature algorithm',
      () =>
        Promise.resolve(
          `${encodePart({ alg: 'none', typ: 'JWT' })}.${encodePart(claimsOf(UNKNOWN_ID))}.`,
        ),
    ],
    [
      'another HMAC algorithm',
      () => jwtService.signAsync(claimsOf(UNKNOWN_ID), { algorithm: 'HS384' }),
    ],
    ['no session id', () => jwtService.signAsync({ sub: UNKNOWN_ID })],
  ])('gets the one 401 and no challenge: %s', async (_label, sign) => {
    const response = await api.withToken(await sign()).get(API_ROUTES.auth.me)

    expect(response.status).toBe(401)
    expect(response.body).toEqual(UNAUTHORIZED_BODY)
    expect(response.headers['www-authenticate']).toBeUndefined()
  })

  test('gets the same answer as no token at all', async () => {
    const response = await api.anonymous.get(API_ROUTES.auth.me)

    expect(response.status).toBe(401)
    expect(response.body).toEqual(UNAUTHORIZED_BODY)
    expect(response.headers['www-authenticate']).toBeUndefined()
  })
})

describe('the Authorization header', () => {
  test.each([
    ['another scheme', (token: string) => `Token ${token}`],
    ['the JWT scheme', (token: string) => `JWT ${token}`],
    ['two spaces after the scheme', (token: string) => `Bearer  ${token}`],
    ['a word after the token', (token: string) => `Bearer ${token} more`],
  ])('is refused with %s before a good token', async (_label, toHeader) => {
    const { accessToken } = await logInAda()

    const response = await api
      .withAuthorization(toHeader(accessToken))
      .get(API_ROUTES.auth.me)

    expect(response.status).toBe(401)
    expect(response.body).toEqual(UNAUTHORIZED_BODY)
  })

  test('takes the scheme in capitals', async () => {
    const { accessToken } = await logInAda()

    const response = await api
      .withAuthorization(`BEARER ${accessToken}`)
      .get(API_ROUTES.auth.me)

    expect(response.status).toBe(200)
  })
})

describe('the deleted users', () => {
  test('are refused while their tokens live', async () => {
    const { accessToken, user } = await logInAda()

    await deletedUsersService.remember(user.id)

    const response = await api.withToken(accessToken).get(API_ROUTES.auth.me)

    expect(response.status).toBe(401)
    expect(response.body).toEqual(UNAUTHORIZED_BODY)
  })

  test('are looked up once for a request', async () => {
    const { accessToken, user } = await logInAda()
    const isKnown = vi.spyOn(deletedUsersService, 'isKnown')

    await api.withToken(accessToken).get(API_ROUTES.auth.me)

    expect(isKnown).toHaveBeenCalledExactlyOnceWith(user.id)
  })

  test('are not refused while Redis fails', async () => {
    const { accessToken, user } = await logInAda()

    await deletedUsersService.remember(user.id)
    fakeRedis.failWith(new Error('Redis is down'))

    const response = await api.withToken(accessToken).get(API_ROUTES.auth.me)

    expect(response.status).toBe(200)
  })

  test('answers 500, not 401, when the lookup itself breaks', async () => {
    const { accessToken } = await logInAda()

    vi.spyOn(deletedUsersService, 'isKnown').mockRejectedValue(new Error('a bug'))

    const response = await api.withToken(accessToken).get(API_ROUTES.auth.me)

    expect(response.status).toBe(500)
  })
})

describe('a public route', () => {
  test('does not read the token', async () => {
    const isKnown = vi.spyOn(deletedUsersService, 'isKnown')

    const response = await api.withToken('not-a-jwt').get(API_ROUTES.root)

    expect(response.status).toBe(200)
    expect(isKnown).not.toHaveBeenCalled()
  })
})

describe('a public route with an optional user', () => {
  function previewAs(token: string) {
    return api.withToken(token).get(API_ROUTES.invites.link(TOKEN))
  }

  async function storeLinkOfMember() {
    const teamId = seedWorkspace()
    const userId = randomUUID()

    storeInvite(teamId)
    join(userId, teamId, WORKSPACE_ROLE.MEMBER)

    const token = await jwtService.signAsync(claimsOf(userId))

    return { userId, token }
  }

  test('takes a deleted user for a guest', async () => {
    const { userId, token } = await storeLinkOfMember()

    await deletedUsersService.remember(userId)

    const response = await previewAs(token)

    expect(response.status).toBe(200)
    expect(response.body).not.toHaveProperty('workspaceSlug')
  })

  test('reads the user while Redis fails', async () => {
    const { token } = await storeLinkOfMember()

    fakeRedis.failWith(new Error('Redis is down'))

    const response = await previewAs(token)

    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('workspaceSlug', TEAM_SLUG)
  })

  test('answers 500 when the lookup itself breaks', async () => {
    const { token } = await storeLinkOfMember()

    vi.spyOn(deletedUsersService, 'isKnown').mockRejectedValue(new Error('a bug'))

    const response = await previewAs(token)

    expect(response.status).toBe(500)
  })

  test('takes a bad token for a guest without a challenge', async () => {
    await storeLinkOfMember()

    const response = await previewAs('not-a-jwt')

    expect(response.status).toBe(200)
    expect(response.body).not.toHaveProperty('workspaceSlug')
    expect(response.headers['www-authenticate']).toBeUndefined()
  })
})
