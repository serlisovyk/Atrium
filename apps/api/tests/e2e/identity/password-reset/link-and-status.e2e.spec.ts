import type { INestApplication } from '@nestjs/common'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {
  PASSWORD_RESET_TOKEN_MAX_LENGTH,
  passwordResetLinkResponseSchema,
  passwordResetStatusResponseSchema,
} from '@atrium/shared'
import { hashToken } from '@shared/utils'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import {
  ADA_ID,
  ADMIN_EMAIL,
  ADMIN_ID,
  createResetApp,
  makeToken,
  ONE_HOUR_MS,
  RESET_LIMIT,
  storeLink,
  TOO_LONG_TOKEN,
  userOf,
} from '@tests/support/domain/password-reset'
import { db, fakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { RETRY_AFTER_PATTERN } from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'

let app: INestApplication
let api: ApiClient

beforeEach(async () => {
  ;({ app, api } = await createResetApp())
})

afterEach(() => app.close())

describe('POST /api/v1/admin/users/:id/reset-link', () => {
  test('answers 201 with the token and an expiry 24 hours ahead', async () => {
    const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.resetLink(ADA_ID))

    const { token, expiresAt } = passwordResetLinkResponseSchema.parse(response.body)
    const expiresIn = Date.parse(expiresAt) - Date.now()

    expect(response.status).toBe(201)
    expect(token.length).toBeGreaterThanOrEqual(32)
    expect(expiresIn).toBeGreaterThan(24 * ONE_HOUR_MS - 5000)
    expect(expiresIn).toBeLessThanOrEqual(24 * ONE_HOUR_MS)
  })

  test('stores the hash of the token and the token nowhere', async () => {
    const token = await makeToken(api)

    expect(fakePrisma.passwordResetLink.create).toHaveBeenCalledWith({
      data: {
        userId: ADA_ID,
        tokenHash: hashToken(token),
        expiresAt: expect.any(Date),
      },
      select: { expiresAt: true },
    })
    expect(JSON.stringify(db.passwordResetLinks)).not.toContain(token)
  })

  test('gives a different token every time and drops the older unused links of the account', async () => {
    const first = await makeToken(api)
    const second = await makeToken(api)

    expect(second).not.toBe(first)
    expect(fakePrisma.passwordResetLink.deleteMany).toHaveBeenCalledWith({
      where: { userId: ADA_ID, usedAt: null },
    })
    expect((await api.anonymous.get(API_ROUTES.passwordReset(first))).status).toBe(
      404,
    )
    expect((await api.anonymous.get(API_ROUTES.passwordReset(second))).status).toBe(
      200,
    )
  })

  test('leaves the links of another account alone', async () => {
    storeLink('grace-token', { userId: UNKNOWN_ID })

    await makeToken(api)

    expect(
      (await api.anonymous.get(API_ROUTES.passwordReset('grace-token'))).status,
    ).toBe(200)
  })

  test('works in one transaction', async () => {
    await makeToken(api)

    expect(fakePrisma.runTransaction).toHaveBeenCalledTimes(1)
  })

  test('gives a banned account a link and does not lift the ban', async () => {
    const ada = userOf(ADA_ID)

    if (ada) ada.bannedAt = new Date()

    const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.resetLink(ADA_ID))

    expect(response.status).toBe(201)
    expect(userOf(ADA_ID)?.bannedAt).not.toBeNull()
  })

  test('answers 403 CANNOT_RESET_ADMIN_LINK for the admin account and stores no link', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.resetLink(ADMIN_ID))

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('CANNOT_RESET_ADMIN_LINK')
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
    expect(fakePrisma.auditEvent.create).not.toHaveBeenCalled()
  })

  test('answers 403 CANNOT_RESET_ADMIN_LINK for every account of the list', async () => {
    await app.close()
    ;({ app, api } = await createTestApp({
      adminEmails: [ADMIN_EMAIL, 'ada@example.com'],
    }))

    const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.resetLink(ADA_ID))

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('CANNOT_RESET_ADMIN_LINK')
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 404 for an unknown account and stores no link', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.resetLink(UNKNOWN_ID))

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 400 for an id that is not an id', async () => {
    const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.resetLink('ada'))

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 404 to an account that is not the admin and stores no link', async () => {
    const response = await api.as(ADA_ID).post(API_ROUTES.admin.resetLink(ADA_ID))

    expect(response.status).toBe(404)
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 404 to everyone when no admin is configured', async () => {
    await app.close()
    ;({ app, api } = await createTestApp({ adminEmails: [] }))

    const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.resetLink(ADA_ID))

    expect(response.status).toBe(404)
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.post(API_ROUTES.admin.resetLink(ADA_ID))

    expect(response.status).toBe(401)
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
  })
})

describe('GET /api/v1/password-reset/:token', () => {
  test('answers 200 with the expiry of a valid link and never the token', async () => {
    const token = await makeToken(api)

    const response = await api.anonymous.get(API_ROUTES.passwordReset(token))

    expect(response.status).toBe(200)
    expect(passwordResetStatusResponseSchema.parse(response.body).expiresAt).toMatch(
      /Z$/,
    )
    expect(JSON.stringify(response.body)).not.toContain(token)
  })

  test('changes nothing', async () => {
    const token = await makeToken(api)

    await api.anonymous.get(API_ROUTES.passwordReset(token))
    await api.anonymous.get(API_ROUTES.passwordReset(token))

    expect(fakePrisma.passwordResetLink.updateMany).not.toHaveBeenCalled()
    expect((await api.anonymous.get(API_ROUTES.passwordReset(token))).status).toBe(
      200,
    )
  })

  test('gives the unknown, the expired and the used link one and the same answer', async () => {
    storeLink('expired-token', { expiresAt: new Date(Date.now() - 1000) })
    storeLink('used-token', { usedAt: new Date() })

    const unknown = await api.anonymous.get(
      API_ROUTES.passwordReset('unknown-token'),
    )
    const expired = await api.anonymous.get(
      API_ROUTES.passwordReset('expired-token'),
    )
    const used = await api.anonymous.get(API_ROUTES.passwordReset('used-token'))

    expect([unknown.status, expired.status, used.status]).toEqual([404, 404, 404])
    expect(expired.body).toEqual(unknown.body)
    expect(used.body).toEqual(unknown.body)
    expect(errorCodeOf(unknown)).toBe('NOT_FOUND')
  })

  test('answers 400 to a token that is too long without asking the database', async () => {
    const response = await api.anonymous.get(
      API_ROUTES.passwordReset(TOO_LONG_TOKEN),
    )

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(fakePrisma.passwordResetLink.findFirst).not.toHaveBeenCalled()
  })

  test('answers 404 to a token of the longest length', async () => {
    const response = await api.anonymous.get(
      API_ROUTES.passwordReset('a'.repeat(PASSWORD_RESET_TOKEN_MAX_LENGTH)),
    )

    expect(response.status).toBe(404)
  })

  test('never puts the token in the error', async () => {
    const response = await api.anonymous.get(
      API_ROUTES.passwordReset('secret-looking-token'),
    )

    expect(JSON.stringify(response.body)).not.toContain('secret-looking-token')
  })

  test('refuses the eleventh request from one address with 429 and Retry-After', async () => {
    const statuses: number[] = []

    for (let attempt = 0; attempt < RESET_LIMIT; attempt += 1) {
      statuses.push(
        (await api.anonymous.get(API_ROUTES.passwordReset('unknown-token'))).status,
      )
    }

    const refused = await api.anonymous.get(
      API_ROUTES.passwordReset('unknown-token'),
    )

    expect(statuses).toEqual(Array<number>(RESET_LIMIT).fill(404))
    expect(refused.status).toBe(429)
    expect(errorCodeOf(refused)).toBe('TOO_MANY_REQUESTS')
    expect(refused.get('Retry-After')).toMatch(RETRY_AFTER_PATTERN)
  })
})
