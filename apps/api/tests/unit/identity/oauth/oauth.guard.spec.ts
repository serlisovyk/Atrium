import type { ExecutionContext } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { OAUTH_PROVIDER } from '@atrium/shared'
import { GithubStrategy } from '@modules/identity/oauth/github'
import { OAuthGuard } from '@modules/identity/oauth/oauth.guard'
import { OAuthFlowStore } from '@modules/identity/oauth/oauth.store'
import type { AppEnv } from '@common/config'
import {
  createFakeGithub,
  GITHUB_CREDENTIALS,
} from '@tests/support/fakes/fake-github'
import { API_ROUTES } from '@tests/support/http/api-routes'

const WEB_URL = 'http://localhost:5173'

const STATE = 'the-state'

const github = createFakeGithub()

const configService = new ConfigService<AppEnv, true>({
  app: { webUrl: WEB_URL, isProduction: false },
  oauth: { github: GITHUB_CREDENTIALS },
})

function toCallbackContext(request: object): ExecutionContext {
  const response = { clearCookie: vi.fn(), end: vi.fn(), setHeader: vi.fn() }
  const http = { getRequest: () => request, getResponse: () => response }

  return Object.assign(Object.create(null), { switchToHttp: () => http })
}

beforeAll(() => {
  const store = new OAuthFlowStore(configService)

  new GithubStrategy(GITHUB_CREDENTIALS, WEB_URL, store)
})

afterEach(() => vi.unstubAllGlobals())

describe('OAuthGuard', () => {
  test('hands the profile over without making it the signed-in person', async () => {
    vi.stubGlobal('fetch', github.fetch)
    const request = {
      path: API_ROUTES.auth.oauthCallback(OAUTH_PROVIDER.GITHUB),
      params: { provider: OAUTH_PROVIDER.GITHUB },
      query: { code: 'the-code', state: STATE },
      cookies: { atrium_oauth: { state: STATE, codeVerifier: 'the-verifier' } },
    }

    await new OAuthGuard(configService).canActivate(toCallbackContext(request))

    expect(request).toHaveProperty('oauthOutcome.providerUserId', '1001')
    expect(request).not.toHaveProperty('user')
  })
})
