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

describe('the OpenAPI document of the password reset', () => {
  test('describes the three routes with their answers', async () => {
    const { body } = await api.anonymous.get('/openapi.json')

    const makeDocs = body.paths[API_ROUTES.admin.resetLink('{id}')].post
    const checkDocs = body.paths[API_ROUTES.passwordReset('{token}')].get
    const resetDocs = body.paths[API_ROUTES.passwordReset('{token}')].post

    expect(Object.keys(makeDocs.responses)).toEqual([
      '201',
      '400',
      '401',
      '403',
      '404',
    ])
    expect(makeDocs.security).toEqual([{ bearer: [] }])
    expect(Object.keys(checkDocs.responses)).toEqual(['200', '400', '404', '429'])
    expect(checkDocs.security).toBeUndefined()
    expect(Object.keys(resetDocs.responses)).toEqual(['204', '400', '404', '429'])
    expect(resetDocs.security).toBeUndefined()
  })
})
