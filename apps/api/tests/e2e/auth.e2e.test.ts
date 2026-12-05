import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { errorResponseSchema, registerResponseSchema } from '@atrium/shared'
import { AppModule } from '@app/module'
import { Prisma, PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'

vi.hoisted(() => {
  vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
  vi.stubEnv('JWT_ACCESS_SECRET', 'test-access-secret-of-at-least-32-chars')
})

const REGISTER_PATH = '/api/v1/auth/register'

const REQUEST = {
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  password: 'correct horse battery',
}

interface StoredUser {
  id: string
  email: string
  name: string
  passwordHash: string
}

const storedUsers = new Map<string, StoredUser>()

const fakePrisma = {
  user: {
    create: vi.fn(({ data }: { data: Omit<StoredUser, 'id'> }) => {
      if (storedUsers.has(data.email))
        return Promise.reject(
          new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
            code: 'P2002',
            clientVersion: 'test',
          }),
        )

      const user = { id: crypto.randomUUID(), ...data }

      storedUsers.set(user.email, user)

      return Promise.resolve({ id: user.id, email: user.email, name: user.name })
    }),
  },
}

let app: INestApplication
let server: App

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(PrismaService)
    .useValue(fakePrisma)
    .compile()

  app = moduleRef.createNestApplication()
  app.useLogger(false)
  setupApp(app)
  await app.init()

  server = app.getHttpServer()
})

afterAll(async () => {
  await app.close()
})

beforeEach(() => {
  storedUsers.clear()
  fakePrisma.user.create.mockClear()
})

describe('POST /api/v1/auth/register', () => {
  test('creates the user and answers 201 with its public fields', async () => {
    const response = await request(server).post(REGISTER_PATH).send(REQUEST)

    const { user } = registerResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(user).toMatchObject({ email: REQUEST.email, name: REQUEST.name })
    expect(Object.keys(response.body.user)).toEqual(['id', 'email', 'name'])
    expect(response.text).not.toContain(REQUEST.password)
    expect(response.text).not.toContain('argon2')
  })

  test('stores a trimmed lowercase email and the hash of the password', async () => {
    const response = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REQUEST, email: '  Ada@Example.COM ', name: '  Ada  ' })

    const stored = storedUsers.get(REQUEST.email)

    expect(response.status).toBe(201)
    expect(response.body.user).toMatchObject({ email: REQUEST.email, name: 'Ada' })
    expect(stored?.passwordHash).toMatch(/^\$argon2id\$/)
    expect(stored?.passwordHash).not.toContain(REQUEST.password)
  })

  test('asks the database for the public fields of the user only', async () => {
    await request(server).post(REGISTER_PATH).send(REQUEST)

    expect(fakePrisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({ select: { id: true, email: true, name: true } }),
    )
  })

  test('answers 500 without the cause when the database fails', async () => {
    fakePrisma.user.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await request(server).post(REGISTER_PATH).send(REQUEST)

    expect(response.status).toBe(500)
    expect(response.body.error.code).toBe('INTERNAL')
    expect(response.text).not.toContain('connection lost')
  })

  test('answers 409 with the email field when the email is taken in another case', async () => {
    await request(server).post(REGISTER_PATH).send(REQUEST)

    const response = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REQUEST, email: 'ADA@example.com' })

    expect(response.status).toBe(409)
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true)
    expect(response.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: 'Email is already taken',
        details: { email: 'Email is already taken' },
      },
    })
    expect(storedUsers.size).toBe(1)
  })

  test('answers 400 with the password field for a password of 7 characters', async () => {
    const response = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REQUEST, password: 'x'.repeat(7) })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_FAILED')
    expect(Object.keys(response.body.error.details)).toEqual(['password'])
    expect(storedUsers.size).toBe(0)
  })

  test('answers 400 with every missing field', async () => {
    const response = await request(server).post(REGISTER_PATH).send({})

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_FAILED')
    expect(Object.keys(response.body.error.details).sort()).toEqual([
      'email',
      'name',
      'password',
    ])
  })

  test('answers 400 for an email that is not an email', async () => {
    const response = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REQUEST, email: 'ada' })

    expect(response.status).toBe(400)
    expect(Object.keys(response.body.error.details)).toEqual(['email'])
  })

  test('answers 400 without a body', async () => {
    const response = await request(server).post(REGISTER_PATH)

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_FAILED')
  })

  test('ignores an id sent by the client', async () => {
    const response = await request(server)
      .post(REGISTER_PATH)
      .send({
        ...REQUEST,
        id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
      })

    expect(response.status).toBe(201)
    expect(response.body.user.id).not.toBe('f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11')
  })
})

describe('the OpenAPI document', () => {
  test('describes the answers of the registration', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody } = response.body.paths[REGISTER_PATH].post

    expect(Object.keys(responses)).toEqual(['201', '400', '409'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
  })
})
