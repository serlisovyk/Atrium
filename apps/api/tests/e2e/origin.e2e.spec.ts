import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { createTestApp } from '@tests/support/app/create-test-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'

const FOREIGN_ORIGIN = 'https://evil.example'

const ALLOW_ORIGIN_HEADER = 'access-control-allow-origin'

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

describe('CORS', () => {
  test('sends no Access-Control-Allow-Origin to a foreign origin', async () => {
    const response = await api.anonymous
      .get(API_ROUTES.health)
      .set('Origin', FOREIGN_ORIGIN)

    expect(response.headers[ALLOW_ORIGIN_HEADER]).toBeUndefined()
  })

  test('grants no preflight to a foreign origin', async () => {
    const response = await api.anonymous
      .options(API_ROUTES.health)
      .set('Origin', FOREIGN_ORIGIN)
      .set('Access-Control-Request-Method', 'GET')

    expect(response.headers[ALLOW_ORIGIN_HEADER]).toBeUndefined()
  })
})
