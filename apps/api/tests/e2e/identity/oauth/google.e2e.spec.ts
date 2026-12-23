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
import {
  OAUTH_ERROR_CODE,
  OAUTH_PROVIDER,
  type OAuthErrorCode,
} from '@atrium/shared'
import { PinoLogger } from '@common/logger'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { createLogCapture } from '@tests/support/app/log-capture'
import {
  findOAuthCookie,
  GOOGLE_CODE,
  GOOGLE_CONFIG,
  returnFromProvider,
  signInWithGoogle,
  startSignIn,
} from '@tests/support/domain/oauth'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import {
  createFakeGoogle,
  GOOGLE_ACCESS_TOKEN,
  GOOGLE_CREDENTIALS,
  GOOGLE_ID_TOKEN,
  GOOGLE_URL,
  toGooglePerson,
} from '@tests/support/fakes/fake-google'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { findRefreshCookie, readRefreshToken } from '@tests/support/http/auth'
import { addUser } from '@tests/support/seed/users'
import { TEST_ENV } from '@tests/support/setup/test-env'

const HOME_URL = `${TEST_ENV.WEB_URL}/`

const SECRET_TEXT = 'raw text of Google'

const FAILURE_LINE = 'The sign-in through google failed'

const RANDOM_VALUE_PATTERN = /^[\w-]{43}$/

const google = createFakeGoogle()

vi.hoisted(() => vi.stubEnv('LOG_LEVEL', 'debug'))

const log = createLogCapture()

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp({
    config: GOOGLE_CONFIG,
    logStream: log.stream,
  }))
  app.useLogger(app.get(PinoLogger))
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
  google.reset()
  log.clear()
  vi.stubGlobal('fetch', google.fetch)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function toFailureUrl(code: OAuthErrorCode) {
  return `${TEST_ENV.WEB_URL}/login?error=${code}`
}

function answerOf(url: string, response: () => Response) {
  const answer = google.fetch.getMockImplementation()

  google.fetch.mockImplementation(async (input, init) => {
    if (input === url) return response()

    return answer?.(input, init) ?? Response.error()
  })
}

function expectRefusal(
  response: Awaited<ReturnType<typeof signInWithGoogle>>,
  code: OAuthErrorCode,
) {
  expect(response.status).toBe(302)
  expect(response.get('Location')).toBe(toFailureUrl(code))
  expect(findRefreshCookie(response)).toBeUndefined()
  expect(findOAuthCookie(response.get('Set-Cookie'))).toMatch(/^atrium_oauth=;/)
  expect(db.refreshTokens).toEqual([])
  expect(db.oauthAccounts).toEqual([])
}

describe('GET /api/v1/auth/oauth/google', () => {
  test('redirects to Google with the scope, the state and the PKCE challenge', async () => {
    const { response, location } = await startSignIn(api, OAUTH_PROVIDER.GOOGLE)

    const { state, code_challenge, ...parameters } = Object.fromEntries(
      location.searchParams,
    )

    expect(response.status).toBe(302)
    expect(`${location.origin}${location.pathname}`).toBe(GOOGLE_URL.AUTHORIZE)
    expect(parameters).toEqual({
      response_type: 'code',
      client_id: GOOGLE_CREDENTIALS.clientId,
      redirect_uri: `${TEST_ENV.WEB_URL}/api/v1/auth/oauth/google/callback`,
      scope: 'openid email profile',
      code_challenge_method: 'S256',
    })
    expect(state).toMatch(RANDOM_VALUE_PATTERN)
    expect(code_challenge).toMatch(RANDOM_VALUE_PATTERN)
  })

  test('answers 404 on both routes of GitHub, which has no keys here', async () => {
    const start = await api.anonymous.get(
      API_ROUTES.auth.oauth(OAUTH_PROVIDER.GITHUB),
    )
    const callback = await returnFromProvider(api, OAUTH_PROVIDER.GITHUB, {
      code: GOOGLE_CODE,
      state: 'state',
    })

    expect(start.status).toBe(404)
    expect(callback.status).toBe(404)
  })
})

describe('GET /api/v1/auth/oauth/google/callback', () => {
  test('creates an account without a password, links it and opens a session', async () => {
    const response = await signInWithGoogle(api)

    const [user] = db.users

    expect(response.status).toBe(302)
    expect(response.get('Location')).toBe(HOME_URL)
    expect(findRefreshCookie(response)).toBeDefined()
    expect(db.users).toHaveLength(1)
    expect(user).toMatchObject({
      email: 'grace@example.com',
      name: 'Grace Hopper',
      passwordHash: null,
    })
    expect(db.oauthAccounts).toMatchObject([
      {
        userId: user?.id,
        provider: 'google',
        providerUserId: '108000000000000000001',
        email: 'grace@example.com',
      },
    ])
  })

  test('exchanges the code and reads the profile with the access token', async () => {
    const { cookie, state, location } = await startSignIn(api, OAUTH_PROVIDER.GOOGLE)

    await returnFromProvider(
      api,
      OAUTH_PROVIDER.GOOGLE,
      { code: GOOGLE_CODE, state },
      cookie,
    )

    const [[tokenUrl, tokenInit] = [], [profileUrl, profileInit] = []] =
      google.fetch.mock.calls

    const body = tokenInit?.body

    if (!(body instanceof URLSearchParams)) throw new Error('No form was sent')

    const { code_verifier, ...parameters } = Object.fromEntries(body)

    const challenge = createHash('sha256')
      .update(code_verifier ?? '')
      .digest('base64url')

    expect(tokenUrl).toBe(GOOGLE_URL.TOKEN)
    expect(parameters).toEqual({
      grant_type: 'authorization_code',
      client_id: GOOGLE_CREDENTIALS.clientId,
      client_secret: GOOGLE_CREDENTIALS.clientSecret,
      code: GOOGLE_CODE,
      redirect_uri: `${TEST_ENV.WEB_URL}/api/v1/auth/oauth/google/callback`,
    })
    expect(challenge).toBe(location.searchParams.get('code_challenge'))
    expect(profileUrl).toBe(GOOGLE_URL.USERINFO)
    expect(new Headers(profileInit?.headers).get('Authorization')).toBe(
      `Bearer ${GOOGLE_ACCESS_TOKEN}`,
    )
  })

  test('finds the same account on the next sign-in, also with another email at Google', async () => {
    await signInWithGoogle(api)
    google.person = toGooglePerson({
      email: 'admiral@example.com',
      email_verified: false,
    })

    const response = await signInWithGoogle(api)

    expect(response.get('Location')).toBe(HOME_URL)
    expect(db.users.map(({ email }) => email)).toEqual(['grace@example.com'])
    expect(db.oauthAccounts).toHaveLength(1)
  })

  test.each([
    ['the part of the email before @ without a name', undefined, 'grace.b'],
    ['the part of the email before @ for a blank name', '   ', 'grace.b'],
    ['a name cut to 100 characters', 'n'.repeat(101), 'n'.repeat(100)],
  ])('names the account by %s', async (_label, name, expected) => {
    google.person = toGooglePerson({ name, email: 'Grace.B@Example.COM' })

    await signInWithGoogle(api)

    expect(db.users.map((user) => user.name)).toEqual([expected])
  })

  test.each([
    ['says the email is not verified', { email_verified: false }],
    ['says nothing about the verification', { email_verified: undefined }],
    ['says it in words', { email_verified: 'true' }],
    ['names no email', { email: undefined }],
    ['names no email and no name', { email: undefined, name: undefined }],
    ['names an email the app does not accept', { email: 'not-an-email' }],
  ])('creates nothing when Google %s', async (_label, changes) => {
    google.person = toGooglePerson(changes)

    const response = await signInWithGoogle(api)

    expectRefusal(response, OAUTH_ERROR_CODE.EMAIL_NOT_VERIFIED)
    expect(db.users).toEqual([])
  })

  test('links nothing to an account with the same email', async () => {
    const user = addUser('Grace')

    const response = await signInWithGoogle(api)

    expectRefusal(response, OAUTH_ERROR_CODE.EMAIL_TAKEN)
    expect(db.users).toEqual([user])
  })

  test.each([
    ['another state', { code: GOOGLE_CODE, state: 'another-state' }],
    ['no state', { code: GOOGLE_CODE }],
  ])('refuses %s without asking Google', async (_label, query) => {
    const { cookie } = await startSignIn(api, OAUTH_PROVIDER.GOOGLE)

    const response = await returnFromProvider(
      api,
      OAUTH_PROVIDER.GOOGLE,
      query,
      cookie,
    )

    expectRefusal(response, OAUTH_ERROR_CODE.INVALID_STATE)
    expect(google.fetch).not.toHaveBeenCalled()
  })

  test.each([
    ['access_denied', OAUTH_ERROR_CODE.DENIED],
    ['admin_policy_enforced', OAUTH_ERROR_CODE.PROVIDER_UNAVAILABLE],
  ])('answers the error %s of Google by its own code', async (error, code) => {
    const { cookie, state } = await startSignIn(api, OAUTH_PROVIDER.GOOGLE)

    const response = await returnFromProvider(
      api,
      OAUTH_PROVIDER.GOOGLE,
      { error, error_description: SECRET_TEXT, state },
      cookie,
    )

    expectRefusal(response, code)
    expect(google.fetch).not.toHaveBeenCalled()
    expect(log.text()).toContain('oauth/google/callback 302')
    expect(log.text()).not.toContain(SECRET_TEXT)
  })

  test.each([
    [
      'the token endpoint refuses the code',
      GOOGLE_URL.TOKEN,
      () => Response.json({ error: SECRET_TEXT }, { status: 400 }),
    ],
    [
      'the profile is refused',
      GOOGLE_URL.USERINFO,
      () => Response.json({ error_description: SECRET_TEXT }, { status: 401 }),
    ],
    [
      'the profile is not JSON',
      GOOGLE_URL.USERINFO,
      () => new Response(`<html>${SECRET_TEXT}</html>`),
    ],
    [
      'the profile has no id',
      GOOGLE_URL.USERINFO,
      () => Response.json({ name: SECRET_TEXT }),
    ],
  ])('answers that Google is unavailable when %s', async (_label, url, answer) => {
    answerOf(url, answer)

    const response = await signInWithGoogle(api)

    expectRefusal(response, OAUTH_ERROR_CODE.PROVIDER_UNAVAILABLE)
    expect(db.users).toEqual([])
    expect(log.text()).toContain(FAILURE_LINE)
    expect(log.text()).not.toContain(SECRET_TEXT)
  })

  test('gives up on a Google that does not answer in time', async () => {
    vi.spyOn(AbortSignal, 'timeout').mockImplementation(() =>
      AbortSignal.abort(new DOMException('Too slow', 'TimeoutError')),
    )
    google.fetch.mockImplementation((_input, init) => {
      init?.signal?.throwIfAborted()

      return Promise.resolve(Response.json({}))
    })

    const response = await signInWithGoogle(api)

    expectRefusal(response, OAUTH_ERROR_CODE.PROVIDER_UNAVAILABLE)
    expect(log.text()).toContain('Too slow')
  })

  test('puts no token and no secret into the address, the database or the log', async () => {
    const { cookie, state } = await startSignIn(api, OAUTH_PROVIDER.GOOGLE)

    const response = await returnFromProvider(
      api,
      OAUTH_PROVIDER.GOOGLE,
      { code: GOOGLE_CODE, state },
      cookie,
    )

    const secrets = [
      GOOGLE_CODE,
      state,
      GOOGLE_ACCESS_TOKEN,
      GOOGLE_ID_TOKEN,
      GOOGLE_CREDENTIALS.clientSecret,
      readRefreshToken(response),
    ]

    const kept = `${response.get('Location')} ${JSON.stringify(db)}`

    expect(log.text()).toContain('oauth/google/callback 302')

    for (const secret of secrets) {
      expect(log.text()).not.toContain(secret)
      expect(kept).not.toContain(secret)
    }
  })
})
