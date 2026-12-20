import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { createTestApp } from '@tests/support/app/create-test-app'

const RESET_LINK_PATH = '/api/v1/admin/users/{id}/reset-link'

const RESET_PATH = '/api/v1/password-reset/{token}'

let app: INestApplication
let server: App

beforeAll(async () => {
  ;({ app, server } = await createTestApp())
})

afterAll(() => app.close())

describe('the OpenAPI document of the password reset', () => {
  test('describes the three routes with their answers', async () => {
    const { body } = await request(server).get('/openapi.json')

    const makeDocs = body.paths[RESET_LINK_PATH].post
    const checkDocs = body.paths[RESET_PATH].get
    const resetDocs = body.paths[RESET_PATH].post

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
