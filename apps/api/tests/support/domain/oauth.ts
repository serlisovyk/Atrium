import { OAUTH_PROVIDER, type OAuthProvider } from '@atrium/shared'
import { GITHUB_CREDENTIALS } from '@tests/support/fakes/fake-github'
import { GOOGLE_CREDENTIALS } from '@tests/support/fakes/fake-google'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'

export const OAUTH_COOKIE_NAME = 'atrium_oauth'

export const GITHUB_CONFIG = { 'oauth.github': GITHUB_CREDENTIALS }

export const GOOGLE_CONFIG = { 'oauth.google': GOOGLE_CREDENTIALS }

export const GITHUB_CODE = 'github-authorization-code'

export const GOOGLE_CODE = 'google-authorization-code'

export function findOAuthCookie(setCookies: string[] = []) {
  return setCookies.find((cookie) => cookie.startsWith(`${OAUTH_COOKIE_NAME}=`))
}

export async function startSignIn(api: ApiClient, provider: OAuthProvider) {
  const response = await api.anonymous.get(API_ROUTES.auth.oauth(provider))

  const location = new URL(response.get('Location') ?? '')

  const setCookie = findOAuthCookie(response.get('Set-Cookie')) ?? ''

  const [cookie = ''] = setCookie.split(';')

  const state = location.searchParams.get('state') ?? ''

  return { response, location, setCookie, cookie, state }
}

export function returnFromProvider(
  api: ApiClient,
  provider: OAuthProvider,
  query: Record<string, string>,
  cookie?: string,
) {
  const path = API_ROUTES.auth.oauthCallback(provider)

  const caller = cookie ? api.withCookie(cookie) : api.anonymous

  return caller.get(`${path}?${new URLSearchParams(query).toString()}`)
}

export function startGithubSignIn(api: ApiClient) {
  return startSignIn(api, OAUTH_PROVIDER.GITHUB)
}

export function returnFromGithub(
  api: ApiClient,
  query: Record<string, string>,
  cookie?: string,
) {
  return returnFromProvider(api, OAUTH_PROVIDER.GITHUB, query, cookie)
}

export async function signInWithGithub(api: ApiClient) {
  const { cookie, state } = await startGithubSignIn(api)

  return returnFromGithub(api, { code: GITHUB_CODE, state }, cookie)
}

export async function signInWithGoogle(api: ApiClient) {
  const { cookie, state } = await startSignIn(api, OAUTH_PROVIDER.GOOGLE)

  const query = { code: GOOGLE_CODE, state }

  return returnFromProvider(api, OAUTH_PROVIDER.GOOGLE, query, cookie)
}
