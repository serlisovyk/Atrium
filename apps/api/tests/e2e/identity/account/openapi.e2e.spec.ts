import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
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
import { resetFakePrisma } from '../../../support/fake-prisma'
import { createTestApp, throttlerStorage } from '../../../support/test-app'

const PASSWORD_PATH = '/api/v1/account/password'

const LOGOUT_ALL_PATH = '/api/v1/account/logout-all'

const ACCOUNT_PATH = '/api/v1/account'

let app: INestApplication
let server: App

beforeAll(async () => {
  ;({ app, server } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  throttlerStorage.onApplicationShutdown()
})

afterEach(() => vi.useRealTimers())

describe('the OpenAPI document of the account', () => {
  test('describes the password change with its body, bearer scheme and answers', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[PASSWORD_PATH].post

    expect(Object.keys(responses)).toEqual(['204', '400', '401', '429'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
    expect(security).toEqual([{ bearer: [] }])
  })

  test('describes reading the account with its bearer scheme and answers', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, security } = response.body.paths[ACCOUNT_PATH].get

    expect(Object.keys(responses)).toEqual(['200', '401'])
    expect(security).toEqual([{ bearer: [] }])
  })

  test('describes changing the account with its body, bearer scheme and answers', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[ACCOUNT_PATH].patch

    expect(Object.keys(responses)).toEqual(['200', '400', '401'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
    expect(security).toEqual([{ bearer: [] }])
  })

  test('describes the log out everywhere as an answer without a body', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[LOGOUT_ALL_PATH].post

    expect(Object.keys(responses)).toEqual(['204', '401'])
    expect(requestBody).toBeUndefined()
    expect(security).toEqual([{ bearer: [] }])
  })
})
