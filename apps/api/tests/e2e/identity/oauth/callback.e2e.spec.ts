import { createHash } from 'node:crypto'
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
import { authResponseSchema } from '@atrium/shared'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import {
  findOAuthCookie,
  GITHUB_CODE,
  GITHUB_CONFIG,
  returnFromGithub,
  signInWithGithub,
  startGithubSignIn,
} from '@tests/support/domain/oauth'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import {
  createFakeGithub,
  GITHUB_ACCESS_TOKEN,
  GITHUB_CREDENTIALS,
  GITHUB_URL,
  toGithubPerson,
} from '@tests/support/fakes/fake-github'
import type { ApiClient } from '@tests/support/http/api-client'
import {
  findRefreshCookie,
  readRefreshToken,
  refreshWith,
} from '@tests/support/http/auth'
import { TEST_ENV } from '@tests/support/setup/test-env'

const HOME_URL = `${TEST_ENV.WEB_URL}/`

const github = createFakeGithub()

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp({ config: GITHUB_CONFIG }))
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
  github.reset()
  vi.stubGlobal('fetch', github.fetch)
})

afterEach(() => vi.unstubAllGlobals())

describe('GET /api/v1/auth/oauth/github/callback', () => {
  test('creates an account without a password, links it and opens a session', async () => {
    const response = await signInWithGithub(api)

    const [user] = db.users

    expect(response.status).toBe(302)
    expect(response.get('Location')).toBe(HOME_URL)
    expect(db.users).toHaveLength(1)
    expect(user).toMatchObject({
      email: 'ada@example.com',
      name: 'Ada Lovelace',
      passwordHash: null,
      language: 'uk',
    })
    expect(db.oauthAccounts).toMatchObject([
      {
        userId: user?.id,
        provider: 'github',
        providerUserId: '1001',
        email: 'ada@example.com',
      },
    ])
    expect(db.auditEvents).toEqual([])
  })

  test('sets the refresh cookie of a login, which restores the session', async () => {
    const response = await signInWithGithub(api)

    const cookie = findRefreshCookie(response)

    const refreshed = await refreshWith(api, readRefreshToken(response))

    expect(cookie).toContain('Path=/api/v1/auth;')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Strict')
    expect(authResponseSchema.parse(refreshed.body).user.email).toBe(
      'ada@example.com',
    )
  })

  test('exchanges the code with the secret and the verifier of the challenge', async () => {
    const { cookie, state, location } = await startGithubSignIn(api)

    await returnFromGithub(api, { code: GITHUB_CODE, state }, cookie)

    const [url, init] = github.fetch.mock.calls[0] ?? []

    const body = init?.body

    if (!(body instanceof URLSearchParams)) throw new Error('No form was sent')

    const { code_verifier, ...parameters } = Object.fromEntries(body)

    const challenge = createHash('sha256')
      .update(code_verifier ?? '')
      .digest('base64url')

    expect(url).toBe(GITHUB_URL.TOKEN)
    expect(init?.method).toBe('POST')
    expect(parameters).toEqual({
      grant_type: 'authorization_code',
      client_id: GITHUB_CREDENTIALS.clientId,
      client_secret: GITHUB_CREDENTIALS.clientSecret,
      code: GITHUB_CODE,
      redirect_uri: `${TEST_ENV.WEB_URL}/api/v1/auth/oauth/github/callback`,
    })
    expect(challenge).toBe(location.searchParams.get('code_challenge'))
  })

  test('clears the cookie of the flow and puts no token in the address', async () => {
    const response = await signInWithGithub(api)

    const location = response.get('Location')

    expect(findOAuthCookie(response.get('Set-Cookie'))).toMatch(/^atrium_oauth=;/)
    expect(location).not.toContain(GITHUB_ACCESS_TOKEN)
    expect(location).not.toContain(readRefreshToken(response))
    expect(JSON.stringify(db)).not.toContain(GITHUB_ACCESS_TOKEN)
  })

  test('finds the same account on the next sign-in, also with another email at GitHub', async () => {
    await signInWithGithub(api)
    github.person = toGithubPerson({
      emails: [{ email: 'countess@example.com', primary: true, verified: false }],
    })

    const response = await signInWithGithub(api)

    expect(response.get('Location')).toBe(HOME_URL)
    expect(findRefreshCookie(response)).toBeDefined()
    expect(db.users.map(({ email }) => email)).toEqual(['ada@example.com'])
    expect(db.oauthAccounts).toHaveLength(1)
  })

  test('takes the primary verified email, whatever its letter case', async () => {
    github.person = toGithubPerson({
      emails: [
        { email: 'old@example.com', primary: false, verified: true },
        { email: 'Ada@Example.COM', primary: true, verified: true },
      ],
    })

    await signInWithGithub(api)

    expect(db.users.map(({ email }) => email)).toEqual(['ada@example.com'])
  })

  test.each([
    ['the login without a name', null, 'ada'],
    ['the login for a blank name', '   ', 'ada'],
    ['a name cut to 100 characters', 'n'.repeat(101), 'n'.repeat(100)],
    ['a name not cut inside a character', `${'n'.repeat(99)}😀`, 'n'.repeat(99)],
  ])('names the account by %s', async (_label, name, expected) => {
    github.person = toGithubPerson({ name })

    await signInWithGithub(api)

    expect(db.users.map((user) => user.name)).toEqual([expected])
  })
})
