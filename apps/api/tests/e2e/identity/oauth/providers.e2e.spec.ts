import type { INestApplication } from '@nestjs/common'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { oauthProvidersResponseSchema } from '@atrium/shared'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { GITHUB_CONFIG, GOOGLE_CONFIG } from '@tests/support/domain/oauth'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'

const RATE_LIMIT = 20

let app: INestApplication
let api: ApiClient

beforeEach(() => resetFakeRateLimits())

afterEach(() => app.close())

describe('GET /api/v1/auth/oauth', () => {
  test.each([
    ['no keys', {}, []],
    ['the keys of GitHub', GITHUB_CONFIG, ['github']],
    ['the keys of Google', GOOGLE_CONFIG, ['google']],
    [
      'the keys of both',
      { ...GOOGLE_CONFIG, ...GITHUB_CONFIG },
      ['github', 'google'],
    ],
  ])(
    'lists the providers with %s, without a token',
    async (_label, config, items) => {
      ;({ app, api } = await createTestApp({ config }))

      const response = await api.anonymous.get(API_ROUTES.auth.oauthProviders)

      expect(response.status).toBe(200)
      expect(oauthProvidersResponseSchema.parse(response.body)).toEqual({ items })
    },
  )

  test('answers 429 over the limit of an address', async () => {
    ;({ app, api } = await createTestApp())

    for (let attempt = 0; attempt < RATE_LIMIT; attempt += 1) {
      await api.anonymous.get(API_ROUTES.auth.oauthProviders).expect(200)
    }

    const response = await api.anonymous.get(API_ROUTES.auth.oauthProviders)

    expect(response.status).toBe(429)
    expect(errorCodeOf(response)).toBe('TOO_MANY_REQUESTS')
    expect(response.get('Retry-After')).toBeDefined()
  })
})
