import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { OAUTH_PROVIDER } from '@atrium/shared'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import {
  GITHUB_CODE,
  GITHUB_CONFIG,
  GOOGLE_CODE,
  returnFromGithub,
  returnFromProvider,
  startGithubSignIn,
} from '@tests/support/domain/oauth'
import { GITHUB_CREDENTIALS, GITHUB_URL } from '@tests/support/fakes/fake-github'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { TEST_ENV } from '@tests/support/setup/test-env'

const RATE_LIMIT = 5

const RANDOM_VALUE_PATTERN = /^[\w-]{43}$/

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp({ config: GITHUB_CONFIG }))
})

afterAll(() => app.close())

beforeEach(() => resetFakeRateLimits())

describe('GET /api/v1/auth/oauth/github', () => {
  test('redirects to GitHub with the state and the PKCE challenge', async () => {
    const { response, location } = await startGithubSignIn(api)

    const { state, code_challenge, ...parameters } = Object.fromEntries(
      location.searchParams,
    )

    expect(response.status).toBe(302)
    expect(`${location.origin}${location.pathname}`).toBe(GITHUB_URL.AUTHORIZE)
    expect(parameters).toEqual({
      response_type: 'code',
      client_id: GITHUB_CREDENTIALS.clientId,
      redirect_uri: `${TEST_ENV.WEB_URL}/api/v1/auth/oauth/github/callback`,
      scope: 'read:user user:email',
      code_challenge_method: 'S256',
    })
    expect(state).toMatch(RANDOM_VALUE_PATTERN)
    expect(code_challenge).toMatch(RANDOM_VALUE_PATTERN)
    expect(response.text).not.toContain(GITHUB_CREDENTIALS.clientSecret)
  })

  test('keeps the state and the verifier in a short-lived cookie of the oauth routes', async () => {
    const { setCookie } = await startGithubSignIn(api)

    expect(setCookie).toContain('Max-Age=600;')
    expect(setCookie).toContain('Path=/api/v1/auth/oauth;')
    expect(setCookie).toContain('HttpOnly')
    expect(setCookie).toContain('SameSite=Lax')
    expect(setCookie).not.toContain('Secure')
  })

  test('makes a new state every time', async () => {
    const first = await startGithubSignIn(api)
    const second = await startGithubSignIn(api)

    expect(second.state).not.toBe(first.state)
  })

  test('sends the cookie over https only in production', async () => {
    const production = await createTestApp({
      config: { ...GITHUB_CONFIG, 'app.isProduction': true },
    })

    const { setCookie } = await startGithubSignIn(production.api)

    await production.app.close()

    expect(setCookie).toContain('Secure')
  })

  test('answers 429 over the limit of an address, as a login does', async () => {
    for (let attempt = 0; attempt < RATE_LIMIT; attempt += 1) {
      await startGithubSignIn(api)
    }

    const response = await api.anonymous.get(
      API_ROUTES.auth.oauth(OAUTH_PROVIDER.GITHUB),
    )

    expect(response.status).toBe(429)
    expect(response.get('Retry-After')).toBeDefined()
  })

  test('answers 404 for a provider without a client', async () => {
    const response = await api.anonymous.get(
      API_ROUTES.auth.oauth(OAUTH_PROVIDER.GOOGLE),
    )

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
  })

  test('answers 404 for an unknown provider', async () => {
    const response = await api.anonymous.get(API_ROUTES.auth.oauth('gitlab'))

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
  })

  test('answers 404 on both routes without the keys of Google', async () => {
    const off = await createTestApp()

    const start = await off.api.anonymous.get(
      API_ROUTES.auth.oauth(OAUTH_PROVIDER.GOOGLE),
    )
    const callback = await returnFromProvider(off.api, OAUTH_PROVIDER.GOOGLE, {
      code: GOOGLE_CODE,
      state: 'state',
    })

    await off.app.close()

    expect(start.status).toBe(404)
    expect(callback.status).toBe(404)
    expect(start.get('Set-Cookie')).toBeUndefined()
  })

  test('answers 404 on both routes without the keys of GitHub', async () => {
    const off = await createTestApp()

    const start = await off.api.anonymous.get(
      API_ROUTES.auth.oauth(OAUTH_PROVIDER.GITHUB),
    )
    const callback = await returnFromGithub(off.api, {
      code: GITHUB_CODE,
      state: 'state',
    })

    await off.app.close()

    expect(start.status).toBe(404)
    expect(callback.status).toBe(404)
    expect(start.get('Set-Cookie')).toBeUndefined()
  })
})
