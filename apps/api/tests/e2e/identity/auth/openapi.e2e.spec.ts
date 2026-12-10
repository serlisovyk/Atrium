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
import {
  LOGIN_PATH,
  LOGOUT_PATH,
  ME_PATH,
  REFRESH_PATH,
  REGISTER_PATH,
} from '../../../support/requests'
import { createTestApp, throttlerStorage } from '../../../support/test-app'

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

describe('the OpenAPI document', () => {
  test('describes the logout as an answer without a body', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[LOGOUT_PATH].post

    expect(Object.keys(responses)).toEqual(['204'])
    expect(requestBody).toBeUndefined()
    expect(security).toBeUndefined()
  })

  test('describes the answers of the refresh, which needs no body and no bearer token', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[REFRESH_PATH].post

    expect(Object.keys(responses)).toEqual(['200', '401', '429'])
    expect(requestBody).toBeUndefined()
    expect(security).toBeUndefined()
  })

  test('describes the answers of the current user and its bearer scheme', async () => {
    const response = await request(server).get('/openapi.json')

    const { paths, components } = response.body
    const { responses, security } = paths[ME_PATH].get

    expect(Object.keys(responses)).toEqual(['200', '401'])
    expect(security).toEqual([{ bearer: [] }])
    expect(components.securitySchemes.bearer).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    })
  })

  test('describes the answers of the login', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody } = response.body.paths[LOGIN_PATH].post

    expect(Object.keys(responses)).toEqual(['200', '400', '401', '429'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
  })

  test('describes the answers of the registration', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody } = response.body.paths[REGISTER_PATH].post

    expect(Object.keys(responses)).toEqual(['201', '400', '409', '429'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
  })
})
