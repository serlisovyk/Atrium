import type { INestApplication } from '@nestjs/common'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

afterEach(() => vi.useRealTimers())

describe('the OpenAPI document of the account', () => {
  test('describes the password change with its body, bearer scheme and answers', async () => {
    const response = await api.anonymous.get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[API_ROUTES.account.password].post

    expect(Object.keys(responses)).toEqual(['204', '400', '401', '429'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
    expect(security).toEqual([{ bearer: [] }])
  })

  test('describes reading the account with its bearer scheme and answers', async () => {
    const response = await api.anonymous.get('/openapi.json')

    const { responses, security } = response.body.paths[API_ROUTES.account.root].get

    expect(Object.keys(responses)).toEqual(['200', '401'])
    expect(security).toEqual([{ bearer: [] }])
  })

  test('describes changing the account with its body, bearer scheme and answers', async () => {
    const response = await api.anonymous.get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[API_ROUTES.account.root].patch

    expect(Object.keys(responses)).toEqual(['200', '400', '401'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
    expect(security).toEqual([{ bearer: [] }])
  })

  test('describes the log out everywhere as an answer without a body', async () => {
    const response = await api.anonymous.get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[API_ROUTES.account.logoutAll].post

    expect(Object.keys(responses)).toEqual(['204', '401'])
    expect(requestBody).toBeUndefined()
    expect(security).toEqual([{ bearer: [] }])
  })
})
