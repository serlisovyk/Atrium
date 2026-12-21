import type { INestApplication } from '@nestjs/common'
import { hash, verify } from 'argon2'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { SESSION_BUS_EVENT } from '@shared/constants'
import { hashToken } from '@shared/utils'
import { resetFakeRateLimits } from '@tests/support/app/create-test-app'
import { NEW_PASSWORD } from '@tests/support/constants'
import {
  ADA_ID,
  createResetApp,
  EMAIL_FAILURE_LIMIT,
  makeToken,
  RESET_LIMIT,
  storeLink,
  TOO_LONG_TOKEN,
  userOf,
} from '@tests/support/domain/password-reset'
import { db, fakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus } from '@tests/support/fakes/bus-events'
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

describe('POST /api/v1/password-reset/:token', () => {
  test('clears the failed login counter of the account', async () => {
    const ada = userOf(ADA_ID)

    if (ada) ada.passwordHash = await hash('old password of ada')

    const logInWith = (password: string) =>
      api.anonymous.post(API_ROUTES.auth.login, {
        email: 'ada@example.com',
        password,
      })

    for (let attempt = 0; attempt < EMAIL_FAILURE_LIMIT; attempt += 1) {
      await logInWith('wrong password')
      resetFakeRateLimits()
    }

    const locked = await logInWith('wrong password')
    resetFakeRateLimits()

    await api.anonymous.post(API_ROUTES.passwordReset(await makeToken(api)), {
      password: NEW_PASSWORD,
    })
    const afterReset = await logInWith(NEW_PASSWORD)

    expect(locked.status).toBe(429)
    expect(afterReset.status).toBe(200)
  })

  test('answers 204 without a body and stores a hash of the new password', async () => {
    const token = await makeToken(api)

    const response = await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })

    const { passwordHash } = userOf(ADA_ID) ?? { passwordHash: '' }

    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect(passwordHash).not.toContain(NEW_PASSWORD)
    expect(await verify(passwordHash, NEW_PASSWORD)).toBe(true)
  })

  test('answers 400 to a token that is too long and changes nothing', async () => {
    const response = await api.anonymous.post(
      API_ROUTES.passwordReset(TOO_LONG_TOKEN),
      {
        password: NEW_PASSWORD,
      },
    )

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(fakePrisma.runTransaction).not.toHaveBeenCalled()
  })

  test('marks the link used and closes every session of the account in one transaction', async () => {
    const token = await makeToken(api)
    fakePrisma.runTransaction.mockClear()

    await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })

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
    const token = await makeToken(api)
    await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })
    fakePrisma.user.update.mockClear()
    fakePrisma.refreshToken.deleteMany.mockClear()

    const second = await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: 'another password',
    })
    const unknown = await api.anonymous.post(
      API_ROUTES.passwordReset('unknown-token'),
      {
        password: NEW_PASSWORD,
      },
    )

    expect(second.status).toBe(404)
    expect(second.body).toEqual(unknown.body)
    expect(fakePrisma.user.update).not.toHaveBeenCalled()
    expect(fakePrisma.refreshToken.deleteMany).not.toHaveBeenCalled()
  })

  test('answers an expired link like an unknown one and changes nothing', async () => {
    storeLink('expired-token', { expiresAt: new Date(Date.now() - 1000) })

    const expired = await api.anonymous.post(
      API_ROUTES.passwordReset('expired-token'),
      {
        password: NEW_PASSWORD,
      },
    )
    const unknown = await api.anonymous.post(
      API_ROUTES.passwordReset('unknown-token'),
      {
        password: NEW_PASSWORD,
      },
    )

    expect(expired.status).toBe(404)
    expect(expired.body).toEqual(unknown.body)
    expect(userOf(ADA_ID)?.passwordHash).toBe('old-hash')
    expect(fakePrisma.refreshToken.deleteMany).not.toHaveBeenCalled()
  })

  test('lets exactly one of two parallel requests through', async () => {
    const token = await makeToken(api)

    const answers = await Promise.all([
      api.anonymous.post(API_ROUTES.passwordReset(token), {
        password: NEW_PASSWORD,
      }),
      api.anonymous.post(API_ROUTES.passwordReset(token), {
        password: NEW_PASSWORD,
      }),
    ])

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

    const response = await api.anonymous.post(
      API_ROUTES.passwordReset('raced-token'),
      {
        password: NEW_PASSWORD,
      },
    )
    const unknown = await api.anonymous.post(
      API_ROUTES.passwordReset('unknown-token'),
      {
        password: NEW_PASSWORD,
      },
    )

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
      const token = await makeToken(api)

      const response = await api.anonymous.post(
        API_ROUTES.passwordReset(token),
        body,
      )

      expect(response.status).toBe(400)
      expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
      expect(response.body.error.details).toHaveProperty('password')
      expect(fakePrisma.passwordResetLink.updateMany).not.toHaveBeenCalled()
      expect((await api.anonymous.get(API_ROUTES.passwordReset(token))).status).toBe(
        200,
      )
    },
  )

  test('refuses the eleventh request from one address with 429 and changes nothing', async () => {
    const token = await makeToken(api)

    for (let attempt = 0; attempt < RESET_LIMIT; attempt += 1) {
      await api.anonymous.post(API_ROUTES.passwordReset(token), {})
    }

    const refused = await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })

    expect(refused.status).toBe(429)
    expect(errorCodeOf(refused)).toBe('TOO_MANY_REQUESTS')
    expect(refused.get('Retry-After')).toMatch(RETRY_AFTER_PATTERN)
    expect(userOf(ADA_ID)?.passwordHash).toBe('old-hash')
  })
})

describe('POST /api/v1/password-reset/:token, session events on the bus', () => {
  test('announces the end of the sessions and waits for the listeners', async () => {
    const token = await makeToken(api)

    const bus = spyOnBus(app)

    const response = await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })

    expect(response.status).toBe(204)
    expect(bus.sent(SESSION_BUS_EVENT.ENDED)).toEqual([{ userId: ADA_ID }])
  })

  test('announces nothing for an unknown link', async () => {
    const bus = spyOnBus(app)

    const response = await api.anonymous.post(
      API_ROUTES.passwordReset('an-unknown-token'),
      {
        password: NEW_PASSWORD,
      },
    )

    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(bus.isSilent()).toBe(true)
  })
})
