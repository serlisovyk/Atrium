import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { LOGIN_PATH } from '@tests/support/paths/auth'

const LOGIN_LIMIT = 5

const FORWARDED_FOR_HEADER = 'X-Forwarded-For'

let app: INestApplication
let server: App

async function startApp(trustedProxies: number) {
  ;({ app, server } = await createTestApp({
    config: { 'app.trustedProxies': trustedProxies },
  }))
}

function loginFrom(address: string) {
  return request(server).post(LOGIN_PATH).set(FORWARDED_FOR_HEADER, address).send({})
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
