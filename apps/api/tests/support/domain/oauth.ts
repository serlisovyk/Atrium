import { OAUTH_PROVIDER } from '@atrium/shared'
import { GITHUB_CREDENTIALS } from '@tests/support/fakes/fake-github'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'

export const OAUTH_COOKIE_NAME = 'atrium_oauth'

export const GITHUB_CONFIG = { 'oauth.github': GITHUB_CREDENTIALS }

export const GITHUB_CODE = 'github-authorization-code'

export function findOAuthCookie(setCookies: string[] = []) {
  return setCookies.find((cookie) => cookie.startsWith(`${OAUTH_COOKIE_NAME}=`))
}

export async function startGithubSignIn(api: ApiClient) {
  const response = await api.anonymous.get(
    API_ROUTES.auth.oauth(OAUTH_PROVIDER.GITHUB),
  )

  const location = new URL(response.get('Location') ?? '')

  const setCookie = findOAuthCookie(response.get('Set-Cookie')) ?? ''

  const [cookie = ''] = setCookie.split(';')

  const state = location.searchParams.get('state') ?? ''

  return { response, location, setCookie, cookie, state }
}

export function returnFromGithub(
  api: ApiClient,
  query: Record<string, string>,
  cookie?: string,
) {
  const path = API_ROUTES.auth.oauthCallback(OAUTH_PROVIDER.GITHUB)

  const caller = cookie ? api.withCookie(cookie) : api.anonymous

  return caller.get(`${path}?${new URLSearchParams(query).toString()}`)
}

export async function signInWithGithub(api: ApiClient) {
  const { cookie, state } = await startGithubSignIn(api)

  return returnFromGithub(api, { code: GITHUB_CODE, state }, cookie)
}
