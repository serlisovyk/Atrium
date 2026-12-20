import request from 'supertest'
import type { App } from 'supertest/types'
import { PASSWORD, USER_NAME } from '@tests/support/constants'
import {
  REGISTER_PATH,
  LOGIN_PATH,
  REFRESH_PATH,
  LOGOUT_PATH,
} from '@tests/support/paths/auth'

export const REFRESH_COOKIE_NAME = 'atrium_refresh'

export const CLEARED_COOKIE_PATTERN = /^atrium_refresh=;/

export const RETRY_AFTER_PATTERN = /^\d+$/

export const REGISTRATION = {
  email: 'ada@example.com',
  name: USER_NAME,
  password: PASSWORD,
}

export function registerUser(server: App, body: object = REGISTRATION) {
  return request(server).post(REGISTER_PATH).send(body)
}

export function logInUser(server: App) {
  return request(server)
    .post(LOGIN_PATH)
    .send({ email: REGISTRATION.email, password: REGISTRATION.password })
}

export function refreshWith(server: App, token?: string) {
  const call = request(server).post(REFRESH_PATH)

  if (!token) return call

  return call.set('Cookie', `${REFRESH_COOKIE_NAME}=${token}`)
}

export function logOutWith(server: App, token?: string) {
  const call = request(server).post(LOGOUT_PATH)

  if (!token) return call

  return call.set('Cookie', `${REFRESH_COOKIE_NAME}=${token}`)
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
