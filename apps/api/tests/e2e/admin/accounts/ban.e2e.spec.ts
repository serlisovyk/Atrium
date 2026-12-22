import type { INestApplication } from '@nestjs/common'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { adminUserResponseSchema } from '@atrium/shared'
import { SESSION_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { USER_NAME } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addUser } from '@tests/support/seed/users'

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
  avatarFile: {
    select: { id: true, purpose: true, key: true, name: true, mime: true },
  },
}

const listedRows = [
  {
    id: ADA_ID,
    email: 'ada@example.com',
    name: USER_NAME,
    createdAt: new Date('2026-12-05T10:00:00.000Z'),
    bannedAt: null,
    banReason: null,
    avatarFile: null,
  },
  {
    id: '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33',
    email: 'grace@example.com',
    name: 'Grace Hopper',
    createdAt: new Date('2026-12-04T10:00:00.000Z'),
    bannedAt: new Date('2026-12-06T09:30:00.000Z'),
    banReason: 'Spam',
    avatarFile: null,
  },
]

let app: INestApplication
let api: ApiClient

const BAN_BODY = { reason: 'Spam' }

beforeEach(() => {
  resetFakePrisma()
  addUser('Admin', { id: ADMIN_ID })
  addUser('Ada', { id: ADA_ID })
  fakePrisma.user.findMany.mockResolvedValue(listedRows)
  fakePrisma.user.count.mockResolvedValue(41)
})

afterEach(() => app.close())

describe('POST /api/v1/admin/users/:id/ban', () => {
  beforeEach(async () => {
    ;({ app, api } = await createTestApp({
      adminEmails: [ADMIN_EMAIL],
    }))
  })

  test('answers 200 with the banned account, its time and its reason', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADA_ID), { reason: '  Spam  ' })

    const { user } = adminUserResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(user.id).toBe(ADA_ID)
    expect(user.banReason).toBe('Spam')
    expect(Date.now() - Date.parse(user.bannedAt ?? '')).toBeLessThan(5000)
  })

  test('stores the time and the trimmed reason and asks for the listed fields only', async () => {
    await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADA_ID), { reason: '  Spam  ' })

    expect(fakePrisma.user.update).toHaveBeenCalledWith({
      where: { id: ADA_ID },
      data: { bannedAt: expect.any(Date), banReason: 'Spam' },
      select: ADMIN_USER_SELECT,
    })
  })

  test('closes every session of the account in the same transaction', async () => {
    await api.as(ADMIN_ID).post(API_ROUTES.admin.banUser(ADA_ID), BAN_BODY)

    expect(fakePrisma.runTransaction).toHaveBeenCalled()
    expect(fakePrisma.refreshToken.deleteMany).toHaveBeenCalledWith({
      where: { userId: ADA_ID },
    })
  })

  test('answers 200 again for an account that is banned already', async () => {
    const first = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADA_ID), BAN_BODY)
    const second = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADA_ID), { reason: 'Another reason' })

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
    expect(second.body.user.banReason).toBe('Another reason')
  })

  test('answers 500 without the cause when the database fails', async () => {
    fakePrisma.user.update.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADA_ID), BAN_BODY)

    expect(response.status).toBe(500)
    expect(errorCodeOf(response)).toBe('INTERNAL')
    expect(response.text).not.toContain('connection lost')
  })

  test('answers 400 CANNOT_BAN_SELF for the admin and changes nothing', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADMIN_ID), BAN_BODY)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('CANNOT_BAN_SELF')
    expect(fakePrisma.user.update).not.toHaveBeenCalled()
    expect(fakePrisma.refreshToken.deleteMany).not.toHaveBeenCalled()
  })

  test('answers 403 CANNOT_BAN_SERVER_ADMIN for another admin of the list and changes nothing', async () => {
    await app.close()
    ;({ app, api } = await createTestApp({
      adminEmails: [ADMIN_EMAIL, 'ada@example.com'],
    }))

    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADA_ID), BAN_BODY)

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('CANNOT_BAN_SERVER_ADMIN')
    expect(fakePrisma.user.update).not.toHaveBeenCalled()
    expect(fakePrisma.refreshToken.deleteMany).not.toHaveBeenCalled()
    expect(fakePrisma.auditEvent.create).not.toHaveBeenCalled()
  })

  test('answers 404 for an unknown account and closes no session', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(
        API_ROUTES.admin.banUser('6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33'),
        BAN_BODY,
      )

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
    expect(fakePrisma.refreshToken.deleteMany).not.toHaveBeenCalled()
  })

  test('answers 400 for an id that is not an id', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser('ada'), BAN_BODY)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(fakePrisma.user.update).not.toHaveBeenCalled()
  })

  test.each([
    ['no reason', {}],
    ['an empty reason', { reason: '' }],
    ['a blank reason', { reason: '   ' }],
    ['a reason over 500 characters', { reason: 'r'.repeat(501) }],
  ])('answers 400 with the reason field for %s', async (_label, body) => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADA_ID), body)

    expect(response.status).toBe(400)
    expect(response.body.error.details).toHaveProperty('reason')
    expect(fakePrisma.user.update).not.toHaveBeenCalled()
  })

  test('answers 404 to an account that is not the admin and bans no one', async () => {
    const response = await api
      .as(ADA_ID)
      .post(API_ROUTES.admin.banUser(ADMIN_ID), BAN_BODY)

    expect(response.status).toBe(404)
    expect(fakePrisma.user.update).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.post(
      API_ROUTES.admin.banUser(ADA_ID),
      BAN_BODY,
    )

    expect(response.status).toBe(401)
    expect(fakePrisma.user.update).not.toHaveBeenCalled()
  })
})

describe('POST /api/v1/admin/users/:id/unban', () => {
  beforeEach(async () => {
    ;({ app, api } = await createTestApp({
      adminEmails: [ADMIN_EMAIL],
    }))
  })

  test('answers 500 without the cause when the database fails', async () => {
    fakePrisma.user.update.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.unbanUser(ADA_ID))

    expect(response.status).toBe(500)
    expect(errorCodeOf(response)).toBe('INTERNAL')
    expect(response.text).not.toContain('connection lost')
  })

  test('answers 200 and clears the time and the reason', async () => {
    const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.unbanUser(ADA_ID))

    expect(response.status).toBe(200)
    expect(adminUserResponseSchema.parse(response.body).user).toMatchObject({
      id: ADA_ID,
      bannedAt: null,
      banReason: null,
    })
    expect(fakePrisma.user.update).toHaveBeenCalledWith({
      where: { id: ADA_ID },
      data: { bannedAt: null, banReason: null },
      select: ADMIN_USER_SELECT,
    })
  })

  test('answers 200 again for an account that is not banned', async () => {
    const first = await api.as(ADMIN_ID).post(API_ROUTES.admin.unbanUser(ADA_ID))
    const second = await api.as(ADMIN_ID).post(API_ROUTES.admin.unbanUser(ADA_ID))

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
  })

  test('does not open a session', async () => {
    await api.as(ADMIN_ID).post(API_ROUTES.admin.unbanUser(ADA_ID))

    expect(fakePrisma.refreshToken.deleteMany).not.toHaveBeenCalled()
  })

  test('answers 404 for an unknown account', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.unbanUser('6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33'))

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
  })

  test('answers 404 to an account that is not the admin', async () => {
    const response = await api.as(ADA_ID).post(API_ROUTES.admin.unbanUser(ADA_ID))

    expect(response.status).toBe(404)
    expect(fakePrisma.user.update).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.post(API_ROUTES.admin.unbanUser(ADA_ID))

    expect(response.status).toBe(401)
  })
})

describe('POST /api/v1/admin/users/:id/ban, session events on the bus', () => {
  beforeEach(async () => {
    ;({ app, api } = await createTestApp({
      adminEmails: [ADMIN_EMAIL],
    }))
  })

  test('announces the end of the sessions of the banned account and waits for the listeners', async () => {
    const bus = spyOnBus(app)

    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADA_ID), BAN_BODY)

    expect(response.status).toBe(200)
    expect(bus.sent(SESSION_BUS_EVENT.ENDED)).toEqual([{ userId: ADA_ID }])
  })

  test('announces nothing when the admin bans themselves', async () => {
    const bus = spyOnBus(app)

    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADMIN_ID), BAN_BODY)

    expect(response.status).toBe(400)
    expect(bus.isSilent()).toBe(true)
  })
})
