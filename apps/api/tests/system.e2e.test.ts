import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { errorResponseSchema, healthResponseSchema } from '@atrium/shared'
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'

vi.hoisted(() => {
  vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
})

const OVERSIZED_BODY_LENGTH = 200_000

let app: INestApplication
let server: App

function mockDatabase(isUp: boolean) {
  vi.spyOn(app.get(PrismaService), 'isDatabaseUp').mockResolvedValue(isUp)
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile()

  app = moduleRef.createNestApplication()
  app.useLogger(false)
  setupApp(app)
  await app.init()

  server = app.getHttpServer()
})

afterAll(async () => {
  await app.close()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('GET /api/v1', () => {
  test('welcomes the caller', async () => {
    const response = await request(server).get('/api/v1')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ message: 'Welcome to the Atrium API' })
  })
})

describe('GET /api/v1/health', () => {
  test('answers ok with the server time when the database is up', async () => {
    mockDatabase(true)
    const before = Date.now()

    const response = await request(server).get('/api/v1/health')
    const health = healthResponseSchema.parse(response.body)
    const answeredAt = Date.parse(health.timestamp)

    expect(response.status).toBe(200)
    expect(health.status).toBe('ok')
    expect(answeredAt).toBeGreaterThanOrEqual(before)
  })

  test('answers 503 when the database is down', async () => {
    mockDatabase(false)

    const response = await request(server).get('/api/v1/health')

    expect(response.status).toBe(503)
    expect(response.body).toEqual({
      error: { code: 'SERVICE_UNAVAILABLE', message: 'Database is unavailable' },
    })
  })

  test('answers 500 without a stack trace on an unexpected error', async () => {
    vi.spyOn(app.get(PrismaService), 'isDatabaseUp').mockRejectedValue(
      new Error('pool exploded at s3cret-host'),
    )

    const response = await request(server).get('/api/v1/health')

    expect(response.status).toBe(500)
    expect(response.body).toEqual({
      error: { code: 'INTERNAL', message: expect.any(String) },
    })
    expect(response.text).not.toContain('s3cret-host')
  })
})

describe('the error envelope', () => {
  test('answers an unknown route with 404', async () => {
    const response = await request(server).get('/api/v1/missing')

    expect(response.status).toBe(404)
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: expect.any(String) },
    })
  })

  test('answers a malformed JSON body with 400', async () => {
    const response = await request(server)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"broken"')

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_FAILED')
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true)
  })

  test('answers a body over the size limit with 413', async () => {
    const response = await request(server)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ text: 'x'.repeat(OVERSIZED_BODY_LENGTH) }))

    expect(response.status).toBe(413)
    expect(response.body.error.code).toBe('BAD_REQUEST')
  })
})

describe('the OpenAPI document', () => {
  test('describes the answers of the system endpoints', async () => {
    const response = await request(server).get('/openapi.json')
    const { paths, components } = response.body
    const healthResponses = paths['/api/v1/health'].get.responses
    const schemaOf = (status: string) => {
      const ref: string =
        healthResponses[status].content['application/json'].schema.$ref
      const name = ref.split('/').at(-1) ?? ''

      return components.schemas[name]
    }

    expect(response.status).toBe(200)
    expect(Object.keys(paths)).toEqual(
      expect.arrayContaining(['/api/v1', '/api/v1/health']),
    )
    expect(Object.keys(schemaOf('200').properties)).toEqual(['status', 'timestamp'])
    expect(Object.keys(schemaOf('503').properties)).toEqual(['error'])
  })

  test('is shown by Swagger UI at /docs', async () => {
    const response = await request(server).get('/docs')

    expect(response.status).toBe(200)
    expect(response.type).toBe('text/html')
  })
})
