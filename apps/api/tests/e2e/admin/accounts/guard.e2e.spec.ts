import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { SESSION_ID, USER_NAME } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addUser } from '@tests/support/seed/users'

const USERS_PATH = '/api/v1/admin/users'

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const ADA_EMAIL = 'ada@example.com'

const GRACE_ID = '7d2e4b63-2e4f-4b9c-8c5a-6f7e8d9c0a44'

const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

const listedRows = [
  {
    id: ADA_ID,
    email: 'ada@example.com',
    name: USER_NAME,
    createdAt: new Date('2026-12-05T10:00:00.000Z'),
    bannedAt: null,
    banReason: null,
  },
  {
    id: '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33',
    email: 'grace@example.com',
    name: 'Grace Hopper',
    createdAt: new Date('2026-12-04T10:00:00.000Z'),
    bannedAt: new Date('2026-12-06T09:30:00.000Z'),
    banReason: 'Spam',
  },
]

let app: INestApplication
let jwtService: JwtService
let server: App

async function post(userId: string | null, path: string, body?: object) {
  const call = request(server).post(path).send(body)

  if (!userId) return call

  const token = await jwtService.signAsync({ sub: userId, sid: SESSION_ID })

  return call.set('Authorization', `Bearer ${token}`)
}

function banAs(
  userId: string | null,
  id: string,
  body: object = { reason: 'Spam' },
) {
  return post(userId, `${USERS_PATH}/${id}/ban`, body)
}

function unbanAs(userId: string | null, id: string) {
  return post(userId, `${USERS_PATH}/${id}/unban`)
}

async function getUsers(userId: string | null = ADMIN_ID, query = '') {
  const call = request(server).get(`${USERS_PATH}${query}`)

  if (!userId) return call

  const token = await jwtService.signAsync({ sub: userId, sid: SESSION_ID })

  return call.set('Authorization', `Bearer ${token}`)
}

beforeEach(() => {
  resetFakePrisma()
  addUser('Admin', { id: ADMIN_ID })
  addUser('Ada', { id: ADA_ID })
  addUser('Grace', { id: GRACE_ID })
  fakePrisma.user.findMany.mockResolvedValue(listedRows)
  fakePrisma.user.count.mockResolvedValue(41)
})

afterEach(() => app.close())

describe('the server admin guard', () => {
  test('lets the account of ADMIN_EMAIL in', async () => {
    ;({ app, server, jwtService } = await createTestApp({
      adminEmails: [ADMIN_EMAIL],
    }))

    const response = await getUsers(ADMIN_ID)

    expect(response.status).toBe(200)
  })

  test('lets every account of the list in and answers a third one 404', async () => {
    ;({ app, server, jwtService } = await createTestApp({
      adminEmails: [ADMIN_EMAIL, ADA_EMAIL],
    }))

    const first = await getUsers(ADMIN_ID)
    const second = await getUsers(ADA_ID)
    const third = await getUsers(GRACE_ID)

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
    expect(third.status).toBe(404)
  })

  test('answers another account 404 NOT_FOUND and reads no accounts', async () => {
    ;({ app, server, jwtService } = await createTestApp({
      adminEmails: [ADMIN_EMAIL],
    }))

    const response = await getUsers(ADA_ID)

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
    expect(fakePrisma.user.findMany).not.toHaveBeenCalled()
  })

  test('answers every account 404 when no admin is configured', async () => {
    ;({ app, server, jwtService } = await createTestApp({ adminEmails: [] }))

    const admin = await getUsers(ADMIN_ID)
    const ada = await getUsers(ADA_ID)

    expect(admin.status).toBe(404)
    expect(ada.status).toBe(404)
    expect(fakePrisma.user.findMany).not.toHaveBeenCalled()
  })

  test('answers 404 when the account of a valid token no longer exists', async () => {
    ;({ app, server, jwtService } = await createTestApp({
      adminEmails: [ADMIN_EMAIL],
    }))
    db.users.splice(
      db.users.findIndex(({ id }) => id === ADMIN_ID),
      1,
    )

    const response = await getUsers(ADMIN_ID)

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token and with a bad one', async () => {
    ;({ app, server, jwtService } = await createTestApp({
      adminEmails: [ADMIN_EMAIL],
    }))

    const missing = await getUsers(null)
    const bad = await request(server)
      .get(USERS_PATH)
      .set('Authorization', 'Bearer not-a-jwt')

    expect(missing.status).toBe(401)
    expect(bad.status).toBe(401)
  })
})

describe('the admin routes when no admin is configured', () => {
  test('answers 404 to ban and unban, whoever asks', async () => {
    ;({ app, server, jwtService } = await createTestApp({ adminEmails: [] }))

    const ban = await banAs(ADMIN_ID, ADA_ID)
    const unban = await unbanAs(ADMIN_ID, ADA_ID)

    expect(ban.status).toBe(404)
    expect(unban.status).toBe(404)
    expect(fakePrisma.user.update).not.toHaveBeenCalled()
  })
})
