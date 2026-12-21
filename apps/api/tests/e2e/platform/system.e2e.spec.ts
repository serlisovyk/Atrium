import {
  BadGatewayException,
  Logger,
  ServiceUnavailableException,
  type INestApplication,
} from '@nestjs/common'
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
import { errorResponseSchema, healthResponseSchema } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { RedisService } from '@common/redis'
import { createTestApp } from '@tests/support/app/create-test-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'

const OVERSIZED_BODY_LENGTH = 200_000

const UNLIMITED_CALLS = 200

let app: INestApplication
let api: ApiClient

function mockDatabase(isUp: boolean) {
  vi.spyOn(app.get(PrismaService), 'isDatabaseUp').mockResolvedValue(isUp)
}

function mockRedis(isUp: boolean) {
  vi.spyOn(app.get(RedisService), 'isUp').mockResolvedValue(isUp)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp({ hasFakeDatabase: false }))
})

afterAll(() => app.close())

beforeEach(() => mockRedis(true))

afterEach(() => vi.restoreAllMocks())

describe('GET /api/v1', () => {
  test('welcomes the caller', async () => {
    const response = await api.anonymous.get(API_ROUTES.root)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ message: 'Welcome to the Atrium API' })
  })
})

describe('GET /api/v1/health', () => {
  test('answers ok with the server time when the database is up', async () => {
    mockDatabase(true)
    const before = Date.now()

    const response = await api.anonymous.get(API_ROUTES.health)
    const health = healthResponseSchema.parse(response.body)
    const answeredAt = Date.parse(health.timestamp)

    expect(response.status).toBe(200)
    expect(health.status).toBe('ok')
    expect(answeredAt).toBeGreaterThanOrEqual(before)
  })

  test('is not rate limited', async () => {
    mockDatabase(true)

    const statuses: number[] = []

    for (let attempt = 0; attempt < UNLIMITED_CALLS; attempt += 1) {
      const response = await api.anonymous.get(API_ROUTES.health)

      statuses.push(response.status)
    }

    expect(statuses).toEqual(Array<number>(UNLIMITED_CALLS).fill(200))
  })

  test('answers 503 when the database is down', async () => {
    mockDatabase(false)

    const response = await api.anonymous.get(API_ROUTES.health)

    expect(response.status).toBe(503)
    expect(response.body).toEqual({
      error: { code: 'SERVICE_UNAVAILABLE', message: 'Database is unavailable' },
    })
  })

  test('answers 503 naming Redis when only Redis is down', async () => {
    mockDatabase(true)
    mockRedis(false)

    const response = await api.anonymous.get(API_ROUTES.health)

    expect(response.status).toBe(503)
    expect(response.body).toEqual({
      error: { code: 'SERVICE_UNAVAILABLE', message: 'Redis is unavailable' },
    })
  })

  test('names the database when both the database and Redis are down', async () => {
    mockDatabase(false)
    mockRedis(false)

    const response = await api.anonymous.get(API_ROUTES.health)

    expect(response.status).toBe(503)
    expect(response.body.error.message).toBe('Database is unavailable')
  })

  test('answers ok when the database answers the probe query', async () => {
    const query = vi
      .spyOn(app.get(PrismaService).db, '$queryRaw')
      .mockResolvedValue([])

    const response = await api.anonymous.get(API_ROUTES.health)

    expect(response.status).toBe(200)
    expect(query).toHaveBeenCalledOnce()
  })

  test('answers 503 when the probe query fails', async () => {
    vi.spyOn(app.get(PrismaService).db, '$queryRaw').mockRejectedValue(
      new Error('connection refused'),
    )

    const response = await api.anonymous.get(API_ROUTES.health)

    expect(response.status).toBe(503)
    expect(errorCodeOf(response)).toBe('SERVICE_UNAVAILABLE')
  })

  test('answers 500 without a stack trace on an unexpected error', async () => {
    vi.spyOn(app.get(PrismaService), 'isDatabaseUp').mockRejectedValue(
      new Error('pool exploded at s3cret-host'),
    )

    const response = await api.anonymous.get(API_ROUTES.health)

    expect(response.status).toBe(500)
    expect(response.body).toEqual({
      error: { code: 'INTERNAL', message: expect.any(String) },
    })
    expect(response.text).not.toContain('s3cret-host')
  })

  test('logs an unexpected error and a client error not at all', async () => {
    const logError = vi.spyOn(Logger.prototype, 'error').mockReturnValue()
    const exception = new Error('pool exploded')
    vi.spyOn(app.get(PrismaService), 'isDatabaseUp').mockRejectedValue(exception)

    await api.anonymous.get(API_ROUTES.health)
    expect(logError).toHaveBeenCalledWith(exception)

    logError.mockClear()
    await api.anonymous.get(API_ROUTES.missing)
    expect(logError).not.toHaveBeenCalled()
  })

  test('answers a server error without a code of its own as INTERNAL', async () => {
    vi.spyOn(Logger.prototype, 'error').mockReturnValue()
    vi.spyOn(app.get(PrismaService), 'isDatabaseUp').mockRejectedValue(
      new BadGatewayException('upstream at s3cret-host'),
    )

    const response = await api.anonymous.get(API_ROUTES.health)

    expect(response.status).toBe(500)
    expect(errorCodeOf(response)).toBe('INTERNAL')
    expect(response.text).not.toContain('s3cret-host')
  })

  test('answers with the code an exception names when it is a known one', async () => {
    vi.spyOn(app.get(PrismaService), 'isDatabaseUp').mockRejectedValue(
      new ServiceUnavailableException({ message: 'Try later', code: 'NOT_FOUND' }),
    )

    const response = await api.anonymous.get(API_ROUTES.health)

    expect(response.status).toBe(503)
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Try later' },
    })
  })

  test('ignores a code an exception names when it is not a known one', async () => {
    vi.spyOn(app.get(PrismaService), 'isDatabaseUp').mockRejectedValue(
      new ServiceUnavailableException({ message: 'Try later', code: 'MADE_UP' }),
    )

    const response = await api.anonymous.get(API_ROUTES.health)

    expect(response.status).toBe(503)
    expect(errorCodeOf(response)).toBe('SERVICE_UNAVAILABLE')
  })

  test('keeps a server error with a code of its own as INTERNAL', async () => {
    vi.spyOn(Logger.prototype, 'error').mockReturnValue()
    vi.spyOn(app.get(PrismaService), 'isDatabaseUp').mockRejectedValue(
      new BadGatewayException({ message: 'x', code: 'CONFLICT' }),
    )

    const response = await api.anonymous.get(API_ROUTES.health)

    expect(response.status).toBe(500)
    expect(errorCodeOf(response)).toBe('INTERNAL')
  })

  test('answers a thrown value that is not an error as INTERNAL', async () => {
    vi.spyOn(Logger.prototype, 'error').mockReturnValue()
    vi.spyOn(app.get(PrismaService), 'isDatabaseUp').mockRejectedValue('boom')

    const response = await api.anonymous.get(API_ROUTES.health)

    expect(response.status).toBe(500)
    expect(errorCodeOf(response)).toBe('INTERNAL')
  })
})

describe('the error envelope', () => {
  test('answers an unknown route with 404', async () => {
    const response = await api.anonymous.get(API_ROUTES.missing)

    expect(response.status).toBe(404)
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: expect.any(String) },
    })
  })

  test('answers a malformed JSON body with 400', async () => {
    const response = await api.anonymous
      .post(API_ROUTES.health)
      .set('Content-Type', 'application/json')
      .send('{"broken"')

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true)
  })

  test('answers a body over the size limit with 413', async () => {
    const response = await api.anonymous
      .post(API_ROUTES.health)
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ text: 'x'.repeat(OVERSIZED_BODY_LENGTH) }))

    expect(response.status).toBe(413)
    expect(errorCodeOf(response)).toBe('BAD_REQUEST')
  })
})

describe('security headers', () => {
  test('marks an answer nosniff and not framable, without X-Powered-By', async () => {
    const response = await api.anonymous.get(API_ROUTES.root)

    expect(response.headers['x-content-type-options']).toBe('nosniff')
    expect(response.headers['x-frame-options']).toBe('SAMEORIGIN')
    expect(response.headers['x-powered-by']).toBeUndefined()
  })

  test('marks an error answer the same way', async () => {
    const notFound = await api.anonymous.get(API_ROUTES.missing)
    const malformed = await api.anonymous
      .post(API_ROUTES.health)
      .set('Content-Type', 'application/json')
      .send('{"broken"')

    for (const response of [notFound, malformed]) {
      expect(response.headers['x-content-type-options']).toBe('nosniff')
      expect(response.headers['x-powered-by']).toBeUndefined()
    }
  })

  test('sends a content security policy with Swagger UI', async () => {
    const response = await api.anonymous.get('/docs')

    expect(response.status).toBe(200)
    expect(response.headers['content-security-policy']).toContain(
      "default-src 'self'",
    )
  })

  test('does not send Strict-Transport-Security outside production', async () => {
    const response = await api.anonymous.get(API_ROUTES.root)

    expect(response.headers['strict-transport-security']).toBeUndefined()
  })

  test('sends Strict-Transport-Security in production', async () => {
    const { app: productionApp, api: productionApi } = await createTestApp({
      config: { 'app.isProduction': true },
      hasFakeDatabase: false,
    })

    const response = await productionApi.anonymous.get(API_ROUTES.root)

    await productionApp.close()

    expect(response.headers['strict-transport-security']).toContain('max-age=')
  })
})

describe('the OpenAPI document', () => {
  test('describes the answers of the system endpoints', async () => {
    const response = await api.anonymous.get('/openapi.json')
    const { paths, components } = response.body
    const healthResponses = paths[API_ROUTES.health].get.responses
    const schemaOf = (status: string) => {
      const ref: string =
        healthResponses[status].content['application/json'].schema.$ref
      const name = ref.split('/').at(-1) ?? ''

      return components.schemas[name]
    }

    expect(response.status).toBe(200)
    expect(Object.keys(paths)).toEqual(
      expect.arrayContaining([API_ROUTES.root, API_ROUTES.health]),
    )
    expect(Object.keys(schemaOf('200').properties)).toEqual(['status', 'timestamp'])
    expect(Object.keys(schemaOf('503').properties)).toEqual(['error'])
  })

  test('is shown by Swagger UI at /docs', async () => {
    const response = await api.anonymous.get('/docs')

    expect(response.status).toBe(200)
    expect(response.type).toBe('text/html')
  })
})
