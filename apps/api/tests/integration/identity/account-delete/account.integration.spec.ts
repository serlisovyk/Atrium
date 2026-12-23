import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  authResponseSchema,
  ERROR_CODE,
  workspacesResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { NEW_PASSWORD, PASSWORD } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { CLEARED_COOKIE_PATTERN, refreshWith } from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'
import {
  deleteAccount,
  registerAccount,
} from '@tests/support/integration/account-deletion'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'

const EMAIL_DOMAIN = '@account-delete-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { uniqueEmail, logIn, createWorkspace, deleteTestData } =
  createIntegrationHelpers(
    () => api,
    () => prisma,
    EMAIL_DOMAIN,
  )

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

function findUser(id: string) {
  return prisma.db.user.findUnique({ where: { id } })
}

describe('DELETE /api/v1/account on PostgreSQL', () => {
  test('deletes the user, clears the cookie and records it', async () => {
    const account = await registerAccount(api, uniqueEmail())

    const response = await deleteAccount(api, account)

    const events = await prisma.db.auditEvent.findMany({
      where: { actorId: account.id, type: AUDIT_EVENT_TYPE.ACCOUNT_DELETED },
    })

    expect(response.status).toBe(204)
    expect(response.headers['set-cookie']?.[0]).toMatch(CLEARED_COOKIE_PATTERN)
    expect(await findUser(account.id)).toBeNull()
    expect(events).toMatchObject([{ targetId: account.id, details: null }])
  })

  test('refuses a wrong password and changes nothing', async () => {
    const account = await registerAccount(api, uniqueEmail())

    const response = await deleteAccount(api, account, NEW_PASSWORD)

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({
      currentPassword: 'WRONG_PASSWORD',
    })
    expect(await findUser(account.id)).not.toBeNull()
  })

  test('refuses a request without a body or without a token', async () => {
    const account = await registerAccount(api, uniqueEmail())

    await resetRedisRateLimits()

    const empty = await api.as(account).delete(API_ROUTES.account.root)

    const anonymous = await api.anonymous.delete(API_ROUTES.account.root, {
      currentPassword: PASSWORD,
    })

    expect(empty.status).toBe(400)
    expect(anonymous.status).toBe(401)
    expect(await findUser(account.id)).not.toBeNull()
  })

  test('ends the login and the refresh of the deleted account', async () => {
    const account = await registerAccount(api, uniqueEmail())

    await deleteAccount(api, account)
    await resetRedisRateLimits()

    const login = await logIn(account.email)

    const refresh = await refreshWith(api, account.refreshToken)

    expect(login.status).toBe(401)
    expect(errorCodeOf(login)).toBe(ERROR_CODE.INVALID_CREDENTIALS)
    expect(refresh.status).toBe(401)
  })

  test('frees the email for a new account that gets nothing of the old one', async () => {
    const email = uniqueEmail()
    const account = await registerAccount(api, email)

    await createWorkspace(account, 'Mine')
    await deleteAccount(api, account)

    const next = await registerAccount(api, email)

    const response = await api.as(next).get(API_ROUTES.workspaces)

    const login = await logIn(email)

    expect(next.id).not.toBe(account.id)
    expect(workspacesResponseSchema.parse(response.body).workspaces).toEqual([])
    expect(authResponseSchema.parse(login.body).user.id).toBe(next.id)
  })
})
