import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'

const REGISTER_PATH = '/api/v1/auth/register'

const LOGIN_PATH = '/api/v1/auth/login'

const PASSWORD = 'correct horse battery'

const EMAIL_DOMAIN = '@auth-integration.test'

const CONCURRENT_REGISTRATIONS = 5

let app: INestApplication
let prisma: PrismaService
let server: App

function uniqueEmail() {
  return `${crypto.randomUUID()}${EMAIL_DOMAIN}`
}

function register(email: string) {
  return request(server)
    .post(REGISTER_PATH)
    .send({ email, name: 'Ada Lovelace', password: PASSWORD })
}

function logIn(email: string, password = PASSWORD) {
  return request(server).post(LOGIN_PATH).send({ email, password })
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile()

  app = moduleRef.createNestApplication()
  app.useLogger(false)
  setupApp(app)
  await app.init()

  prisma = app.get(PrismaService)
  server = app.getHttpServer()
})

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_DOMAIN } } })
  await app.close()
})

describe('POST /api/v1/auth/register on PostgreSQL', () => {
  test('stores the email in lowercase and only the hash of the password', async () => {
    const email = uniqueEmail()

    const response = await register(`  ${email.toUpperCase()} `)

    const stored = await prisma.user.findUnique({ where: { email } })

    expect(response.status).toBe(201)
    expect(response.body.user.email).toBe(email)
    expect(stored?.id).toBe(response.body.user.id)
    expect(stored?.passwordHash).toMatch(/^\$argon2id\$/)
    expect(stored?.passwordHash).not.toContain(PASSWORD)
  })

  test('answers 409 for the same email in another case', async () => {
    const email = uniqueEmail()

    await register(email)
    const response = await register(email.toUpperCase())

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('CONFLICT')
    expect(response.body.error.details).toEqual({ email: 'Email is already taken' })
  })

  test('answers one 201 and 409 for the rest of concurrent registrations', async () => {
    const email = uniqueEmail()

    const responses = await Promise.all(
      Array.from({ length: CONCURRENT_REGISTRATIONS }, () => register(email)),
    )

    const statuses = responses.map(({ status }) => status).sort()
    const storedCount = await prisma.user.count({ where: { email } })

    expect(statuses).toEqual([
      201,
      ...Array<number>(CONCURRENT_REGISTRATIONS - 1).fill(409),
    ])
    expect(storedCount).toBe(1)
  })
})

describe('POST /api/v1/auth/login on PostgreSQL', () => {
  test('logs a registered user in with the email in any letter case', async () => {
    const email = uniqueEmail()
    await register(email)

    const login = await logIn(`  ${email.toUpperCase()} `)

    expect(login.status).toBe(200)
    expect(login.body.user.email).toBe(email)
    expect(login.body.accessToken.split('.')).toHaveLength(3)
  })

  test('answers the same 401 for a wrong password and an unknown email', async () => {
    const email = uniqueEmail()
    await register(email)

    const wrongPassword = await logIn(email, 'wrong password')
    const unknownEmail = await logIn(uniqueEmail())

    expect(wrongPassword.status).toBe(401)
    expect(unknownEmail.status).toBe(401)
    expect(unknownEmail.body).toEqual(wrongPassword.body)
  })
})
