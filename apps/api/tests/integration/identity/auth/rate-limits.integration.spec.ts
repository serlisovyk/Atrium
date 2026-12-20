import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PASSWORD, USER_NAME } from '@tests/support/constants'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import { LOGIN_PATH, REGISTER_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@rate-limits-integration.test'

const LOGIN_LIMIT = 5

const EMAIL_FAILURE_LIMIT = 10

const FORWARDED_FOR_HEADER = 'X-Forwarded-For'

const ADDRESS = '203.0.113.7'

const OTHER_ADDRESS = '203.0.113.8'

let app: INestApplication | undefined
let server: App

async function startApp(trustedProxies = 0) {
  ;({ app, server } = await createIntegrationApp({
    'app.trustedProxies': trustedProxies,
  }))
}

function logIn(email: string, address?: string) {
  const call = request(server).post(LOGIN_PATH)

  if (address) call.set(FORWARDED_FOR_HEADER, address)

  return call.send({ email, password: PASSWORD })
}

async function failLogins(email: string, count: number, address?: string) {
  const statuses: number[] = []

  for (let attempt = 0; attempt < count; attempt += 1) {
    statuses.push((await logIn(email, address)).status)
  }

  return statuses
}

let addressCount = 0

function nextAddress() {
  addressCount += 1

  return `198.51.100.${addressCount}`
}

async function failFromAddresses(email: string, count: number) {
  const statuses: number[] = []

  for (let attempt = 0; attempt < count; attempt += 1) {
    const response = await request(server)
      .post(LOGIN_PATH)
      .set(FORWARDED_FOR_HEADER, nextAddress())
      .send({ email, password: 'wrong password' })

    statuses.push(response.status)
  }

  return statuses
}

function uniqueEmail() {
  return `${crypto.randomUUID()}${EMAIL_DOMAIN}`
}

beforeEach(() => resetRedisRateLimits())

afterEach(async () => {
  await app?.close()
  app = undefined
})

describe('the login limit on Redis', () => {
  test('refuses the sixth login of an address with 429', async () => {
    await startApp()
    const email = uniqueEmail()

    const statuses = await failLogins(email, LOGIN_LIMIT)
    const refused = await logIn(email)

    expect(statuses).toEqual(Array<number>(LOGIN_LIMIT).fill(401))
    expect(refused.status).toBe(429)
    expect(Number(refused.get('Retry-After'))).toBeGreaterThan(0)
  })

  test('still refuses the sixth login after the API is started again', async () => {
    await startApp()
    const email = uniqueEmail()
    await failLogins(email, LOGIN_LIMIT)
    await app?.close()

    await startApp()
    const refused = await logIn(email)

    expect(refused.status).toBe(429)
  })

  test('counts the addresses of X-Forwarded-For separately with TRUST_PROXY=1', async () => {
    await startApp(1)
    const email = uniqueEmail()
    await failLogins(email, LOGIN_LIMIT, ADDRESS)

    const refused = await logIn(email, ADDRESS)
    const other = await logIn(email, OTHER_ADDRESS)

    expect(refused.status).toBe(429)
    expect(other.status).toBe(401)
  })

  test('ignores X-Forwarded-For without TRUST_PROXY', async () => {
    await startApp(0)
    const email = uniqueEmail()
    await failLogins(email, LOGIN_LIMIT, ADDRESS)

    const other = await logIn(email, OTHER_ADDRESS)

    expect(other.status).toBe(429)
  })

  test('clears the failed attempts of an email after a successful login', async () => {
    await startApp(1)
    const email = `${crypto.randomUUID()}${EMAIL_DOMAIN}`
    await request(server)
      .post(REGISTER_PATH)
      .send({ email, name: USER_NAME, password: PASSWORD })

    await failFromAddresses(email, EMAIL_FAILURE_LIMIT - 1)
    const success = await logIn(email, nextAddress())
    const afterSuccess = await failFromAddresses(email, EMAIL_FAILURE_LIMIT)
    const refused = await logIn(email, nextAddress())

    expect(success.status).toBe(200)
    expect(afterSuccess).toEqual(Array<number>(EMAIL_FAILURE_LIMIT).fill(401))
    expect(refused.status).toBe(429)
  })
})
