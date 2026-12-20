import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { createTestApp } from '@tests/support/app/create-test-app'

const HEALTH_PATH = '/api/v1/health'

const FOREIGN_ORIGIN = 'https://evil.example'

const ALLOW_ORIGIN_HEADER = 'access-control-allow-origin'

let app: INestApplication
let server: App

beforeAll(async () => {
  ;({ app, server } = await createTestApp())
})

afterAll(() => app.close())

describe('CORS', () => {
  test('sends no Access-Control-Allow-Origin to a foreign origin', async () => {
    const response = await request(server)
      .get(HEALTH_PATH)
      .set('Origin', FOREIGN_ORIGIN)

    expect(response.headers[ALLOW_ORIGIN_HEADER]).toBeUndefined()
  })

  test('grants no preflight to a foreign origin', async () => {
    const response = await request(server)
      .options(HEALTH_PATH)
      .set('Origin', FOREIGN_ORIGIN)
      .set('Access-Control-Request-Method', 'GET')

    expect(response.headers[ALLOW_ORIGIN_HEADER]).toBeUndefined()
  })
})
