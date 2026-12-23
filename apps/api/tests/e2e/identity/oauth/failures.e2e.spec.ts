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
  GITHUB_CODE,
  GITHUB_CONFIG,
  returnFromGithub,
  signInWithGithub,
  startGithubSignIn,
} from '@tests/support/domain/oauth'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import {
  createFakeGithub,
  GITHUB_ACCESS_TOKEN,
  GITHUB_CREDENTIALS,
  GITHUB_URL,
  toGithubPerson,
} from '@tests/support/fakes/fake-github'
import { toForeignKeyError } from '@tests/support/fakes/prisma-errors'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { findRefreshCookie } from '@tests/support/http/auth'
import { addUser } from '@tests/support/seed/users'
import { TEST_ENV } from '@tests/support/setup/test-env'

const SECRET_TEXT = 'raw text of GitHub'

const github = createFakeGithub()

vi.hoisted(() => vi.stubEnv('LOG_LEVEL', 'debug'))

const log = createLogCapture()

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp({
    config: GITHUB_CONFIG,
    logStream: log.stream,
  }))
  app.useLogger(app.get(PinoLogger))
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
  github.reset()
  log.clear()
  vi.stubGlobal('fetch', github.fetch)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function toFailureUrl(code: OAuthErrorCode) {
  return `${TEST_ENV.WEB_URL}/login?error=${code}`
}

function answerOf(url: string, response: () => Response) {
  const answer = github.fetch.getMockImplementation()

  github.fetch.mockImplementation(async (input, init) => {
    if (input === url) return response()

    return answer?.(input, init) ?? Response.error()
  })
}

function expectRefusal(
  response: Awaited<ReturnType<typeof signInWithGithub>>,
  code: OAuthErrorCode,
) {
  expect(response.status).toBe(302)
  expect(response.get('Location')).toBe(toFailureUrl(code))
  expect(findRefreshCookie(response)).toBeUndefined()
  expect(findOAuthCookie(response.get('Set-Cookie'))).toMatch(/^atrium_oauth=;/)
  expect(db.refreshTokens).toEqual([])
  expect(db.oauthAccounts).toEqual([])
}

describe('GET /api/v1/auth/oauth/github/callback, refusals', () => {
  test.each([
    ['another state', { code: GITHUB_CODE, state: 'another-state' }],
    ['no state', { code: GITHUB_CODE }],
    ['nothing at all', {}],
  ])('refuses %s without asking GitHub', async (_label, query) => {
    const { cookie } = await startGithubSignIn(api)

    const response = await returnFromGithub(api, query, cookie)

    expectRefusal(response, OAUTH_ERROR_CODE.INVALID_STATE)
    expect(github.fetch).not.toHaveBeenCalled()
  })

  test.each([
    ['no cookie', undefined],
    ['a malformed cookie', 'atrium_oauth=nonsense'],
  ])('refuses a return with %s', async (_label, cookie) => {
    const { state } = await startGithubSignIn(api)

    const response = await returnFromGithub(
      api,
      { code: GITHUB_CODE, state },
      cookie,
    )

    expectRefusal(response, OAUTH_ERROR_CODE.INVALID_STATE)
    expect(github.fetch).not.toHaveBeenCalled()
  })

  test.each([
    ['access_denied', OAUTH_ERROR_CODE.DENIED],
    ['application_suspended', OAUTH_ERROR_CODE.PROVIDER_UNAVAILABLE],
  ])('answers the error %s of GitHub by its own code', async (error, code) => {
    const { cookie, state } = await startGithubSignIn(api)

    const response = await returnFromGithub(
      api,
      { error, error_description: SECRET_TEXT, state },
      cookie,
    )

    expectRefusal(response, code)
    expect(github.fetch).not.toHaveBeenCalled()
    expect(log.text()).not.toContain(SECRET_TEXT)
  })

  test('answers a denial without the state as a denial', async () => {
    const { cookie } = await startGithubSignIn(api)

    const response = await returnFromGithub(api, { error: 'access_denied' }, cookie)

    expectRefusal(response, OAUTH_ERROR_CODE.DENIED)
    expect(github.fetch).not.toHaveBeenCalled()
  })

  test('refuses a return with the state and no code', async () => {
    const { cookie, state } = await startGithubSignIn(api)

    const response = await returnFromGithub(api, { state }, cookie)

    expectRefusal(response, OAUTH_ERROR_CODE.PROVIDER_UNAVAILABLE)
  })

  test.each([
    ['the primary email is not verified', false, true],
    ['only another email is verified', true, false],
  ])('creates nothing when %s', async (_label, verified, primary) => {
    github.person = toGithubPerson({
      emails: [{ email: 'ada@example.com', primary, verified }],
    })

    const response = await signInWithGithub(api)

    expectRefusal(response, OAUTH_ERROR_CODE.EMAIL_NOT_VERIFIED)
    expect(db.users).toEqual([])
  })

  test.each([
    ['an active account', null],
    ['a banned account', new Date()],
  ])('links nothing to %s with the same email', async (_label, bannedAt) => {
    const user = addUser('Ada', { bannedAt })

    const response = await signInWithGithub(api)

    expectRefusal(response, OAUTH_ERROR_CODE.EMAIL_TAKEN)
    expect(db.users).toEqual([user])
  })

  test('refuses a banned person whose account is linked', async () => {
    await signInWithGithub(api)
    db.refreshTokens.length = 0

    for (const user of db.users) user.bannedAt = new Date()

    const response = await signInWithGithub(api)

    expect(response.get('Location')).toBe(toFailureUrl(OAUTH_ERROR_CODE.BANNED))
    expect(findRefreshCookie(response)).toBeUndefined()
    expect(db.refreshTokens).toEqual([])
  })

  test.each([
    [
      'the token endpoint refuses the code',
      GITHUB_URL.TOKEN,
      () => Response.json({ error: SECRET_TEXT }),
    ],
    [
      'the token endpoint is down',
      GITHUB_URL.TOKEN,
      () => new Response(SECRET_TEXT, { status: 503 }),
    ],
    [
      'the user is not JSON',
      GITHUB_URL.USER,
      () => new Response(`<html>${SECRET_TEXT}</html>`),
    ],
    [
      'the user has no id',
      GITHUB_URL.USER,
      () => Response.json({ login: SECRET_TEXT }),
    ],
    ['the emails are not JSON', GITHUB_URL.EMAILS, () => new Response(SECRET_TEXT)],
    [
      'the emails are not a list',
      GITHUB_URL.EMAILS,
      () => Response.json({ message: SECRET_TEXT }),
    ],
    [
      'the emails are forbidden',
      GITHUB_URL.EMAILS,
      () => Response.json([], { status: 403 }),
    ],
  ])('answers that GitHub is unavailable when %s', async (_label, url, answer) => {
    answerOf(url, answer)

    const response = await signInWithGithub(api)

    expectRefusal(response, OAUTH_ERROR_CODE.PROVIDER_UNAVAILABLE)
    expect(db.users).toEqual([])
    expect(log.text()).not.toContain(SECRET_TEXT)
  })

  test('answers that GitHub is unavailable when the network fails', async () => {
    github.fetch.mockRejectedValue(new TypeError('fetch failed'))

    const response = await signInWithGithub(api)

    expectRefusal(response, OAUTH_ERROR_CODE.PROVIDER_UNAVAILABLE)
    expect(log.text()).toContain('fetch failed')
  })

  test('gives up on a GitHub that does not answer in time', async () => {
    const timeout = vi
      .spyOn(AbortSignal, 'timeout')
      .mockImplementation(() =>
        AbortSignal.abort(new DOMException('Too slow', 'TimeoutError')),
      )
    github.fetch.mockImplementation((_input, init) => {
      init?.signal?.throwIfAborted()

      return Promise.resolve(Response.json({}))
    })

    const response = await signInWithGithub(api)

    expectRefusal(response, OAUTH_ERROR_CODE.PROVIDER_UNAVAILABLE)
    expect(timeout).toHaveBeenCalledWith(5000)
    expect(log.text()).toContain('Too slow')
  })

  test('refuses when the account is deleted before its session opens', async () => {
    fakePrisma.refreshToken.create.mockRejectedValueOnce(toForeignKeyError())

    const response = await signInWithGithub(api)

    expect(response.get('Location')).toBe(
      toFailureUrl(OAUTH_ERROR_CODE.INVALID_STATE),
    )
    expect(findRefreshCookie(response)).toBeUndefined()
  })

  test.each([
    ['a success', false],
    ['a refusal', true],
  ])('writes no secret into the log of %s', async (_label, isTaken) => {
    if (isTaken) addUser('Ada')

    const { cookie, state } = await startGithubSignIn(api)

    const response = await returnFromGithub(
      api,
      { code: GITHUB_CODE, state },
      cookie,
    )

    const secrets = [
      GITHUB_CODE,
      state,
      cookie,
      GITHUB_ACCESS_TOKEN,
      GITHUB_CREDENTIALS.clientSecret,
      response.get('Set-Cookie')?.join() ?? '',
    ]

    const callbackPath = API_ROUTES.auth.oauthCallback(OAUTH_PROVIDER.GITHUB)

    expect(log.text()).toContain(`${callbackPath} 302`)

    for (const secret of secrets) expect(log.text()).not.toContain(secret)
  })
})
