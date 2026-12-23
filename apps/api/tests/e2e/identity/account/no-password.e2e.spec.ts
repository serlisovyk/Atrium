import type { INestApplication } from '@nestjs/common'
import { verify } from 'argon2'
import type * as argon2 from 'argon2'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { DUMMY_PASSWORD } from '@modules/identity/users/users.constants'
import {
  createTestApp,
  resetFakeFailureLimits,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { NEW_PASSWORD } from '@tests/support/constants'
import { userOf } from '@tests/support/domain/account'
import { storeLink, ADA_ID } from '@tests/support/domain/password-reset'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addUser } from '@tests/support/seed/users'

vi.mock('argon2', async (importOriginal) => {
  const { withCheapArgon2 } = await import('@tests/support/fakes/cheap-argon2')
  const actual = withCheapArgon2(await importOriginal<typeof argon2>())

  return { ...actual, verify: vi.fn(actual.verify) }
})

const DUMMY_HASH_PATTERN = /^\$argon2id\$/

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
  resetFakeFailureLimits()
  vi.mocked(verify).mockClear()
  addUser('Ada', { id: ADA_ID, passwordHash: null })
})

function logIn(password: string) {
  return api.anonymous.post(API_ROUTES.auth.login, {
    email: 'ada@example.com',
    password,
  })
}

describe('an account without a password', () => {
  test.each(['any password at all', DUMMY_PASSWORD])(
    'is answered a login with "%s" as a wrong password, after one verification',
    async (password) => {
      const response = await logIn(password)

      expect(response.status).toBe(401)
      expect(errorCodeOf(response)).toBe('INVALID_CREDENTIALS')
      expect(db.refreshTokens).toEqual([])
      expect(verify).toHaveBeenCalledTimes(1)
      expect(verify).toHaveBeenCalledWith(
        expect.stringMatching(DUMMY_HASH_PATTERN),
        password,
      )
    },
  )

  test('is answered a password change as a wrong current password', async () => {
    const response = await api.as(ADA_ID).post(API_ROUTES.account.password, {
      currentPassword: DUMMY_PASSWORD,
      newPassword: NEW_PASSWORD,
    })

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({
      currentPassword: 'WRONG_PASSWORD',
    })
    expect(userOf(ADA_ID)?.passwordHash).toBeNull()
    expect(verify).toHaveBeenCalledTimes(1)
  })

  test('is answered a deletion as a wrong password and stays', async () => {
    const response = await api
      .as(ADA_ID)
      .delete(API_ROUTES.account.root, { currentPassword: DUMMY_PASSWORD })

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({
      currentPassword: 'WRONG_PASSWORD',
    })
    expect(userOf(ADA_ID)).toBeDefined()
    expect(verify).toHaveBeenCalledTimes(1)
  })

  test('gets its first password through a reset link', async () => {
    const token = 'a-reset-token-of-an-account-without-a-password'

    storeLink(token)

    const reset = await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })
    const response = await logIn(NEW_PASSWORD)

    expect(reset.status).toBe(204)
    expect(response.status).toBe(200)
  })
})
