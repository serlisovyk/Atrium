import type { INestApplication } from '@nestjs/common'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'

const LOGIN_LIMIT = 5

const FORWARDED_FOR_HEADER = 'X-Forwarded-For'

let app: INestApplication
let api: ApiClient

async function startApp(trustedProxies: number) {
  ;({ app, api } = await createTestApp({
    config: { 'app.trustedProxies': trustedProxies },
  }))
}

function loginFrom(address: string) {
  return api.anonymous
    .post(API_ROUTES.auth.login, {})
    .set(FORWARDED_FOR_HEADER, address)
}

async function statusesFrom(address: string, count: number) {
  const statuses: number[] = []

  for (let attempt = 0; attempt < count; attempt += 1) {
    statuses.push((await loginFrom(address)).status)
  }

  return statuses
}

beforeEach(() => resetFakeRateLimits())

afterEach(() => app.close())

describe('TRUST_PROXY', () => {
  test('counts the addresses of X-Forwarded-For separately when a proxy is trusted', async () => {
    await startApp(1)

    const first = await statusesFrom('203.0.113.1', LOGIN_LIMIT + 1)
    const second = await statusesFrom('203.0.113.2', LOGIN_LIMIT)

    expect(first).toEqual([400, 400, 400, 400, 400, 429])
    expect(second).toEqual([400, 400, 400, 400, 400])
  })

  test('ignores X-Forwarded-For when no proxy is trusted', async () => {
    await startApp(0)

    const first = await statusesFrom('203.0.113.1', LOGIN_LIMIT)
    const second = await statusesFrom('203.0.113.2', 1)

    expect(first).toEqual([400, 400, 400, 400, 400])
    expect(second).toEqual([429])
  })
})
