import { randomUUID } from 'node:crypto'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'

export const REGISTER_PATH = '/api/v1/auth/register'

export const LOGIN_PATH = '/api/v1/auth/login'

export const ME_PATH = '/api/v1/auth/me'

export const REFRESH_PATH = '/api/v1/auth/refresh'

export const LOGOUT_PATH = '/api/v1/auth/logout'

export const WORKSPACES_PATH = '/api/v1/workspaces'

export const REFRESH_COOKIE_NAME = 'atrium_refresh'

export const CLEARED_COOKIE_PATTERN = /^atrium_refresh=;/

export const RETRY_AFTER_PATTERN = /^\d+$/

export const ONE_SECOND_MS = 1000

export const SESSION_ID = '0195d6c0-0000-7000-8000-000000000002'

export const PASSWORD = 'correct horse battery'

export const REGISTRATION = {
  email: 'ada@example.com',
  name: 'Ada Lovelace',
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

export async function bearerOf(jwtService: JwtService, userId: string) {
  return `Bearer ${await jwtService.signAsync({ sub: userId, sid: randomUUID() })}`
}

export async function sendAs(
  server: App,
  jwtService: JwtService,
  method: 'get' | 'post' | 'patch' | 'delete',
  userId: string,
  path: string,
  body?: object,
) {
  const pending = request(server)
    [method](path)
    .set('Authorization', await bearerOf(jwtService, userId))

  if (!body) return pending

  return pending.send(body)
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
