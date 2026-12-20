import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import { hash, verify } from 'argon2'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  PASSWORD_RESET_TOKEN_MAX_LENGTH,
  passwordResetLinkResponseSchema,
  passwordResetStatusResponseSchema,
} from '@atrium/shared'
import { SESSION_BUS_EVENT } from '@shared/constants'
import { hashToken } from '@shared/utils'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { SESSION_ID } from '@tests/support/constants'
import {
  db,
  fakePrisma,
  resetFakePrisma,
  type StoredResetLink,
} from '@tests/support/fake-prisma'
import { spyOnBus } from '@tests/support/fakes/bus-events'
import { RETRY_AFTER_PATTERN } from '@tests/support/http/auth'
import { LOGIN_PATH } from '@tests/support/paths/auth'
import { addUser } from '@tests/support/seed/users'

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

const UNKNOWN_ID = '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33'

const NEW_PASSWORD = 'battery staple correct'

const RESET_LIMIT = 10

const EMAIL_FAILURE_LIMIT = 10

const TOO_LONG_TOKEN = 'a'.repeat(PASSWORD_RESET_TOKEN_MAX_LENGTH + 1)

const ONE_HOUR_MS = 60 * 60 * 1000

function resetLinkPath(id: string) {
  return `/api/v1/admin/users/${id}/reset-link`
}

function resetPath(token: string) {
  return `/api/v1/password-reset/${token}`
}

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

function userOf(id: string) {
  return db.users.find((user) => user.id === id)
}

async function makeLink(userId: string | null, id = ADA_ID) {
  const call = request(server).post(resetLinkPath(id))

  if (!userId) return call

  const token = await jwtService.signAsync({ sub: userId, sid: SESSION_ID })

  return call.set('Authorization', `Bearer ${token}`)
}

async function makeToken() {
  const response = await makeLink(ADMIN_ID)

  return passwordResetLinkResponseSchema.parse(response.body).token
}

function checkLink(token: string) {
  return request(server).get(resetPath(token))
}

function resetWith(token: string, body: object = { password: NEW_PASSWORD }) {
  return request(server).post(resetPath(token)).send(body)
}

function storeLink(token: string, changes: Partial<StoredResetLink> = {}) {
  db.passwordResetLinks.push({
    id: crypto.randomUUID(),
    userId: ADA_ID,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + ONE_HOUR_MS),
    usedAt: null,
    ...changes,
  })
}

beforeEach(async () => {
  resetFakePrisma()
  addUser('Admin', { id: ADMIN_ID, passwordHash: 'admin-hash' })
  addUser('Ada', { id: ADA_ID, passwordHash: 'old-hash' })
  resetFakeRateLimits()

  app = await createApp([ADMIN_EMAIL])
})

afterEach(() => app.close())

describe('POST /api/v1/admin/users/:id/reset-link', () => {
  test('answers 201 with the token and an expiry 24 hours ahead', async () => {
    const response = await makeLink(ADMIN_ID)

    const { token, expiresAt } = passwordResetLinkResponseSchema.parse(response.body)
    const expiresIn = Date.parse(expiresAt) - Date.now()

    expect(response.status).toBe(201)
    expect(token.length).toBeGreaterThanOrEqual(32)
    expect(expiresIn).toBeGreaterThan(24 * ONE_HOUR_MS - 5000)
    expect(expiresIn).toBeLessThanOrEqual(24 * ONE_HOUR_MS)
  })

  test('stores the hash of the token and the token nowhere', async () => {
    const token = await makeToken()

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
    const first = await makeToken()
    const second = await makeToken()

    expect(second).not.toBe(first)
    expect(fakePrisma.passwordResetLink.deleteMany).toHaveBeenCalledWith({
      where: { userId: ADA_ID, usedAt: null },
    })
    expect((await checkLink(first)).status).toBe(404)
    expect((await checkLink(second)).status).toBe(200)
  })

  test('leaves the links of another account alone', async () => {
    storeLink('grace-token', { userId: UNKNOWN_ID })

    await makeToken()

    expect((await checkLink('grace-token')).status).toBe(200)
  })

  test('works in one transaction', async () => {
    await makeToken()

    expect(fakePrisma.runTransaction).toHaveBeenCalledTimes(1)
  })

  test('gives a banned account a link and does not lift the ban', async () => {
    const ada = userOf(ADA_ID)

    if (ada) ada.bannedAt = new Date()

    const response = await makeLink(ADMIN_ID)

    expect(response.status).toBe(201)
    expect(userOf(ADA_ID)?.bannedAt).not.toBeNull()
  })

  test('answers 403 CANNOT_RESET_ADMIN_LINK for the admin account and stores no link', async () => {
    const response = await makeLink(ADMIN_ID, ADMIN_ID)

    expect(response.status).toBe(403)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'CANNOT_RESET_ADMIN_LINK',
    )
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
    expect(fakePrisma.auditEvent.create).not.toHaveBeenCalled()
  })

  test('answers 403 CANNOT_RESET_ADMIN_LINK for every account of the list', async () => {
    await app.close()
    app = await createApp([ADMIN_EMAIL, 'ada@example.com'])

    const response = await makeLink(ADMIN_ID, ADA_ID)

    expect(response.status).toBe(403)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'CANNOT_RESET_ADMIN_LINK',
    )
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 404 for an unknown account and stores no link', async () => {
    const response = await makeLink(ADMIN_ID, UNKNOWN_ID)

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 400 for an id that is not an id', async () => {
    const response = await makeLink(ADMIN_ID, 'ada')

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_FAILED')
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 404 to an account that is not the admin and stores no link', async () => {
    const response = await makeLink(ADA_ID, ADA_ID)

    expect(response.status).toBe(404)
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 404 to everyone when no admin is configured', async () => {
    await app.close()
    app = await createApp([])

    const response = await makeLink(ADMIN_ID)

    expect(response.status).toBe(404)
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await makeLink(null)

    expect(response.status).toBe(401)
    expect(fakePrisma.passwordResetLink.create).not.toHaveBeenCalled()
  })
})

describe('GET /api/v1/password-reset/:token', () => {
  test('answers 200 with the expiry of a valid link and never the token', async () => {
    const token = await makeToken()

    const response = await checkLink(token)

    expect(response.status).toBe(200)
    expect(passwordResetStatusResponseSchema.parse(response.body).expiresAt).toMatch(
      /Z$/,
    )
    expect(JSON.stringify(response.body)).not.toContain(token)
  })

  test('changes nothing', async () => {
    const token = await makeToken()

    await checkLink(token)
    await checkLink(token)

    expect(fakePrisma.passwordResetLink.updateMany).not.toHaveBeenCalled()
    expect((await checkLink(token)).status).toBe(200)
  })

  test('gives the unknown, the expired and the used link one and the same answer', async () => {
    storeLink('expired-token', { expiresAt: new Date(Date.now() - 1000) })
    storeLink('used-token', { usedAt: new Date() })

    const unknown = await checkLink('unknown-token')
    const expired = await checkLink('expired-token')
    const used = await checkLink('used-token')

    expect([unknown.status, expired.status, used.status]).toEqual([404, 404, 404])
    expect(expired.body).toEqual(unknown.body)
    expect(used.body).toEqual(unknown.body)
    expect(errorResponseSchema.parse(unknown.body).error.code).toBe('NOT_FOUND')
  })

  test('answers 400 to a token that is too long without asking the database', async () => {
    const response = await checkLink(TOO_LONG_TOKEN)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'VALIDATION_FAILED',
    )
    expect(fakePrisma.passwordResetLink.findFirst).not.toHaveBeenCalled()
  })

  test('answers 404 to a token of the longest length', async () => {
    const response = await checkLink('a'.repeat(PASSWORD_RESET_TOKEN_MAX_LENGTH))

    expect(response.status).toBe(404)
  })

  test('never puts the token in the error', async () => {
    const response = await checkLink('secret-looking-token')

    expect(JSON.stringify(response.body)).not.toContain('secret-looking-token')
  })

  test('refuses the eleventh request from one address with 429 and Retry-After', async () => {
    const statuses: number[] = []

    for (let attempt = 0; attempt < RESET_LIMIT; attempt += 1) {
      statuses.push((await checkLink('unknown-token')).status)
    }

    const refused = await checkLink('unknown-token')

    expect(statuses).toEqual(Array<number>(RESET_LIMIT).fill(404))
    expect(refused.status).toBe(429)
    expect(refused.body.error.code).toBe('TOO_MANY_REQUESTS')
    expect(refused.get('Retry-After')).toMatch(RETRY_AFTER_PATTERN)
  })
})

describe('POST /api/v1/password-reset/:token', () => {
  test('clears the failed login counter of the account', async () => {
    const ada = userOf(ADA_ID)

    if (ada) ada.passwordHash = await hash('old password of ada')

    const logIn = (password: string) =>
      request(server).post(LOGIN_PATH).send({ email: 'ada@example.com', password })

    for (let attempt = 0; attempt < EMAIL_FAILURE_LIMIT; attempt += 1) {
      await logIn('wrong password')
      resetFakeRateLimits()
    }

    const locked = await logIn('wrong password')
    resetFakeRateLimits()

    await resetWith(await makeToken())
    const afterReset = await logIn(NEW_PASSWORD)

    expect(locked.status).toBe(429)
    expect(afterReset.status).toBe(200)
  })

  test('answers 204 without a body and stores a hash of the new password', async () => {
    const token = await makeToken()

    const response = await resetWith(token)

    const { passwordHash } = userOf(ADA_ID) ?? { passwordHash: '' }

    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect(passwordHash).not.toContain(NEW_PASSWORD)
    expect(await verify(passwordHash, NEW_PASSWORD)).toBe(true)
  })

  test('answers 400 to a token that is too long and changes nothing', async () => {
    const response = await resetWith(TOO_LONG_TOKEN)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'VALIDATION_FAILED',
    )
    expect(fakePrisma.runTransaction).not.toHaveBeenCalled()
  })

  test('marks the link used and closes every session of the account in one transaction', async () => {
    const token = await makeToken()
    fakePrisma.runTransaction.mockClear()

    await resetWith(token)

    expect(fakePrisma.runTransaction).toHaveBeenCalledTimes(1)
    expect(fakePrisma.passwordResetLink.updateMany).toHaveBeenCalledWith({
      where: {
        tokenHash: hashToken(token),
        usedAt: null,
        expiresAt: { gt: expect.any(Date) },
      },
      data: { usedAt: expect.any(Date) },
    })
    expect(fakePrisma.refreshToken.deleteMany).toHaveBeenCalledWith({
      where: { userId: ADA_ID },
    })
  })

  test('answers a second use like an unknown link and changes nothing', async () => {
    const token = await makeToken()
    await resetWith(token)
    fakePrisma.user.update.mockClear()
    fakePrisma.refreshToken.deleteMany.mockClear()

    const second = await resetWith(token, { password: 'another password' })
    const unknown = await resetWith('unknown-token')

    expect(second.status).toBe(404)
    expect(second.body).toEqual(unknown.body)
    expect(fakePrisma.user.update).not.toHaveBeenCalled()
    expect(fakePrisma.refreshToken.deleteMany).not.toHaveBeenCalled()
  })

  test('answers an expired link like an unknown one and changes nothing', async () => {
    storeLink('expired-token', { expiresAt: new Date(Date.now() - 1000) })

    const expired = await resetWith('expired-token')
    const unknown = await resetWith('unknown-token')

    expect(expired.status).toBe(404)
    expect(expired.body).toEqual(unknown.body)
    expect(userOf(ADA_ID)?.passwordHash).toBe('old-hash')
    expect(fakePrisma.refreshToken.deleteMany).not.toHaveBeenCalled()
  })

  test('lets exactly one of two parallel requests through', async () => {
    const token = await makeToken()

    const answers = await Promise.all([resetWith(token), resetWith(token)])

    expect(answers.map(({ status }) => status).sort()).toEqual([204, 404])
    expect(fakePrisma.refreshToken.deleteMany).toHaveBeenCalledTimes(1)
  })

  test('answers 404 and changes nothing when another request spends the link between the check and the write', async () => {
    storeLink('raced-token')
    fakePrisma.passwordResetLink.updateMany.mockImplementationOnce(() => {
      const [link] = db.passwordResetLinks

      if (link) link.usedAt = new Date()

      return Promise.resolve({ count: 0 })
    })

    const response = await resetWith('raced-token')
    const unknown = await resetWith('unknown-token')

    expect(response.status).toBe(404)
    expect(response.body).toEqual(unknown.body)
    expect(userOf(ADA_ID)?.passwordHash).toBe('old-hash')
    expect(fakePrisma.refreshToken.deleteMany).not.toHaveBeenCalled()
  })

  test.each([
    ['no password', {}],
    ['an empty password', { password: '' }],
    ['a password of 7 characters', { password: 'x'.repeat(7) }],
    ['a password of 129 characters', { password: 'x'.repeat(129) }],
  ])(
    'answers 400 with the password field for %s and keeps the link',
    async (_label, body) => {
      const token = await makeToken()

      const response = await resetWith(token, body)

      expect(response.status).toBe(400)
      expect(response.body.error.code).toBe('VALIDATION_FAILED')
      expect(response.body.error.details).toHaveProperty('password')
      expect(fakePrisma.passwordResetLink.updateMany).not.toHaveBeenCalled()
      expect((await checkLink(token)).status).toBe(200)
    },
  )

  test('refuses the eleventh request from one address with 429 and changes nothing', async () => {
    const token = await makeToken()

    for (let attempt = 0; attempt < RESET_LIMIT; attempt += 1) {
      await resetWith(token, {})
    }

    const refused = await resetWith(token)

    expect(refused.status).toBe(429)
    expect(refused.body.error.code).toBe('TOO_MANY_REQUESTS')
    expect(refused.get('Retry-After')).toMatch(RETRY_AFTER_PATTERN)
    expect(userOf(ADA_ID)?.passwordHash).toBe('old-hash')
  })
})

describe('session events on the bus after a password reset', () => {
  test('announces the end of the sessions and waits for the listeners', async () => {
    const token = await makeToken()

    const bus = spyOnBus(app)

    const response = await resetWith(token)

    expect(response.status).toBe(204)
    expect(bus.sent(SESSION_BUS_EVENT.ENDED)).toEqual([{ userId: ADA_ID }])
  })

  test('announces nothing for an unknown link', async () => {
    const bus = spyOnBus(app)

    const response = await resetWith('an-unknown-token')

    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(bus.isSilent()).toBe(true)
  })
})
