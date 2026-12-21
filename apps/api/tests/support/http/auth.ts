import type request from 'supertest'
import { PASSWORD, USER_NAME } from '@tests/support/constants'
import { REFRESH_COOKIE_NAME, type ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'

export const CLEARED_COOKIE_PATTERN = /^atrium_refresh=;/

export const RETRY_AFTER_PATTERN = /^\d+$/

export const REGISTRATION = {
  email: 'ada@example.com',
  name: USER_NAME,
  password: PASSWORD,
}

export function registerUser(api: ApiClient, body: object = REGISTRATION) {
  return api.anonymous.post(API_ROUTES.auth.register, body)
}

export function logInUser(api: ApiClient) {
  return api.anonymous.post(API_ROUTES.auth.login, {
    email: REGISTRATION.email,
    password: REGISTRATION.password,
  })
}

export function refreshWith(api: ApiClient, token?: string) {
  const caller = token ? api.withRefreshCookie(token) : api.anonymous

  return caller.post(API_ROUTES.auth.refresh)
}

export function logOutWith(api: ApiClient, token?: string) {
  const caller = token ? api.withRefreshCookie(token) : api.anonymous

  return caller.post(API_ROUTES.auth.logout)
}

export function findRefreshCookie(response: request.Response) {
  const cookies = response.get('Set-Cookie') ?? []

  return cookies.find((cookie) => cookie.startsWith(`${REFRESH_COOKIE_NAME}=`))
}

export function readRefreshToken(response: request.Response) {
  const [pair] = findRefreshCookie(response)?.split(';') ?? []

  const token = pair?.slice(REFRESH_COOKIE_NAME.length + 1)

  if (!token) throw new Error('The response sets no refresh cookie')

  return token
}
