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

describe('the OpenAPI document', () => {
  test('describes the logout as an answer without a body', async () => {
    const response = await api.anonymous.get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[API_ROUTES.auth.logout].post

    expect(Object.keys(responses)).toEqual(['204'])
    expect(requestBody).toBeUndefined()
    expect(security).toBeUndefined()
  })

  test('describes the answers of the refresh, which needs no body and no bearer token', async () => {
    const response = await api.anonymous.get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[API_ROUTES.auth.refresh].post

    expect(Object.keys(responses)).toEqual(['200', '401', '429'])
    expect(requestBody).toBeUndefined()
    expect(security).toBeUndefined()
  })

  test('describes the answers of the current user and its bearer scheme', async () => {
    const response = await api.anonymous.get('/openapi.json')

    const { paths, components } = response.body
    const { responses, security } = paths[API_ROUTES.auth.me].get

    expect(Object.keys(responses)).toEqual(['200', '401'])
    expect(security).toEqual([{ bearer: [] }])
    expect(components.securitySchemes.bearer).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    })
  })

  test('describes the answers of the login', async () => {
    const response = await api.anonymous.get('/openapi.json')

    const { responses, requestBody } =
      response.body.paths[API_ROUTES.auth.login].post

    expect(Object.keys(responses)).toEqual(['200', '400', '401', '429'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
  })

  test('describes the answers of the registration', async () => {
    const response = await api.anonymous.get('/openapi.json')

    const { responses, requestBody } =
      response.body.paths[API_ROUTES.auth.register].post

    expect(Object.keys(responses)).toEqual(['201', '400', '409', '429'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
  })
})
