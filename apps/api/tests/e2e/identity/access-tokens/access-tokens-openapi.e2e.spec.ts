import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { createTestApp } from '@tests/support/app/create-test-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

describe('the OpenAPI document of the access tokens', () => {
  test('describes the three routes with their answers', async () => {
    const { body } = await api.anonymous.get('/openapi.json')

    const collection = body.paths[API_ROUTES.account.accessTokens()]
    const item = body.paths[API_ROUTES.account.accessTokens('{id}')]

    expect(Object.keys(collection.post.responses)).toEqual(['201', '400', '401'])
    expect(Object.keys(collection.get.responses)).toEqual(['200', '400', '401'])
    expect(Object.keys(item.delete.responses)).toEqual(['204', '400', '401', '404'])
    expect(collection.post.tags).toEqual(['Access tokens'])
    expect(item.delete.security).toEqual([{ bearer: [] }])
  })
})
