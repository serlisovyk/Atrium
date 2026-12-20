import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { adminUsersResponseSchema, errorResponseSchema } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { SESSION_ID, USER_NAME } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addUser } from '@tests/support/seed/users'

const USERS_PATH = '/api/v1/admin/users'

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

const ADMIN_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  createdAt: true,
  bannedAt: true,
  banReason: true,
}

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

async function createApp(adminEmails: string[]) {
  const testApp = await createTestApp({
    config: { 'auth.adminEmails': adminEmails },
  })

  jwtService = testApp.jwtService
  server = testApp.server

  return testApp.app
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
  fakePrisma.user.findMany.mockResolvedValue(listedRows)
  fakePrisma.user.count.mockResolvedValue(41)
})

afterEach(() => app.close())

describe('GET /api/v1/admin/users', () => {
  beforeEach(async () => {
    app = await createApp([ADMIN_EMAIL])
  })

  test('answers a page of accounts with the ban fields and the total', async () => {
    const response = await getUsers()

    expect(response.status).toBe(200)
    expect(adminUsersResponseSchema.parse(response.body)).toEqual({
      users: [
        {
          id: ADA_ID,
          email: 'ada@example.com',
          name: USER_NAME,
          createdAt: '2026-12-05T10:00:00.000Z',
          bannedAt: null,
          banReason: null,
        },
        {
          id: '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33',
          email: 'grace@example.com',
          name: 'Grace Hopper',
          createdAt: '2026-12-04T10:00:00.000Z',
          bannedAt: '2026-12-06T09:30:00.000Z',
          banReason: 'Spam',
        },
      ],
      total: 41,
      page: 1,
      pageSize: 20,
    })
  })

  test('asks for the first 20 accounts, newest first, with the listed fields only', async () => {
    await getUsers()

    expect(fakePrisma.user.findMany).toHaveBeenCalledWith({
      where: undefined,
      select: ADMIN_USER_SELECT,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: 0,
      take: 20,
    })
  })

  test('skips the earlier pages', async () => {
    const response = await getUsers(ADMIN_ID, '?page=3&pageSize=10')

    expect(response.body).toMatchObject({ page: 3, pageSize: 10 })
    expect(fakePrisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 10 }),
    )
  })

  test('searches the email and the name in any letter case, and counts the same match', async () => {
    await getUsers(ADMIN_ID, '?searchTerm=%20Ada%20')

    const where = {
      OR: [
        { email: { contains: 'Ada', mode: 'insensitive' } },
        { name: { contains: 'Ada', mode: 'insensitive' } },
      ],
    }

    expect(fakePrisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    )
    expect(fakePrisma.user.count).toHaveBeenCalledWith({ where })
  })

  test('treats a blank search as no search', async () => {
    await getUsers(ADMIN_ID, '?searchTerm=%20%20')

    expect(fakePrisma.user.count).toHaveBeenCalledWith({ where: undefined })
  })

  test.each([
    ['page=0', 'page'],
    ['page=10001', 'page'],
    ['page=abc', 'page'],
    ['pageSize=0', 'pageSize'],
    ['pageSize=101', 'pageSize'],
    [`searchTerm=${'x'.repeat(101)}`, 'searchTerm'],
  ])('answers 400 for %s and names the field', async (query, field) => {
    const response = await getUsers(ADMIN_ID, `?${query}`)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toHaveProperty(field)
    expect(fakePrisma.user.findMany).not.toHaveBeenCalled()
  })

  test('leaves no password hash in the answer', async () => {
    const response = await getUsers()

    expect(JSON.stringify(response.body)).not.toMatch(/password/i)
  })
})
