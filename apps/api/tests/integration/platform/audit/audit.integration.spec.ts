import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  auditEventsResponseSchema,
  authResponseSchema,
  passwordResetLinkResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PASSWORD, USER_NAME, NEW_PASSWORD } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'

const EMAIL_DOMAIN = '@audit-integration.test'

const ADMIN_EMAIL = `admin${EMAIL_DOMAIN}`

vi.hoisted(() => {
  vi.stubEnv('ADMIN_EMAILS', 'admin@audit-integration.test')
})

const MAX_PAGE_SIZE = 100

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createWorkspace, uniqueEmail, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function register(email: string) {
  const response = await api.anonymous.post(API_ROUTES.auth.register, {
    email,
    name: USER_NAME,
    password: PASSWORD,
  })

  const { accessToken, user } = authResponseSchema.parse(response.body)

  return { token: accessToken, id: user.id }
}

function countListedEvents() {
  return prisma.db.auditEvent.count({ where: { workspaceId: null } })
}

function getAudit(token: string, query = '') {
  return api
    .withToken(token)
    .get(`${API_ROUTES.admin.audit}?pageSize=${MAX_PAGE_SIZE}${query}`)
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

beforeEach(async () => {
  await resetRedisRateLimits()
  await deleteTestData()
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the audit log on PostgreSQL', () => {
  test('shows the admin the account events of one account, newest first, with the ban reason', async () => {
    const admin = await register(ADMIN_EMAIL)
    const ada = await register(uniqueEmail('ada'))

    await api.as(ada).post(API_ROUTES.account.password, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    })
    await api.as(ada).post(API_ROUTES.account.logoutAll)

    await api.as(admin).post(API_ROUTES.admin.banUser(ada.id), {
      reason: 'Spam',
    })
    await api.as(admin).post(API_ROUTES.admin.unbanUser(ada.id))

    const response = await getAudit(admin.token)

    const { events } = auditEventsResponseSchema.parse(response.body)

    const adaEvents = events.filter(({ target }) => target?.id === ada.id)

    expect(response.status).toBe(200)
    expect(adaEvents.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.ACCOUNT_UNBANNED,
      AUDIT_EVENT_TYPE.ACCOUNT_BANNED,
      AUDIT_EVENT_TYPE.LOGGED_OUT_EVERYWHERE,
      AUDIT_EVENT_TYPE.PASSWORD_CHANGED,
    ])
    expect(adaEvents.map(({ reason }) => reason)).toEqual([null, 'Spam', null, null])
    expect(adaEvents[1]?.actor).toMatchObject({ id: admin.id, email: ADMIN_EMAIL })
    expect(adaEvents[0]?.target).toMatchObject({ id: ada.id, name: USER_NAME })
  })

  test('records a reset link and its use against the account', async () => {
    const admin = await register(ADMIN_EMAIL)
    const ada = await register(uniqueEmail('ada'))

    const link = await api.as(admin).post(API_ROUTES.admin.resetLink(ada.id))

    const { token } = passwordResetLinkResponseSchema.parse(link.body)

    await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })

    const response = await getAudit(admin.token)

    const { events } = auditEventsResponseSchema.parse(response.body)

    const adaEvents = events.filter(({ target }) => target?.id === ada.id)

    expect(adaEvents.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.PASSWORD_RESET,
      AUDIT_EVENT_TYPE.RESET_LINK_CREATED,
    ])
    expect(adaEvents[1]?.actor).toMatchObject({ id: admin.id, email: ADMIN_EMAIL })
  })

  test('holds no password or token in a stored event or in the answer', async () => {
    const admin = await register(ADMIN_EMAIL)
    const ada = await register(uniqueEmail('ada'))

    await api.as(ada).post(API_ROUTES.account.password, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    })
    await api.as(admin).post(API_ROUTES.admin.banUser(ada.id), {
      reason: 'Spam',
    })

    const storedAuditEvents = await prisma.db.auditEvent.findMany({
      where: { targetId: ada.id },
    })

    const response = await getAudit(admin.token)

    for (const text of [JSON.stringify(storedAuditEvents), response.text]) {
      for (const secret of [PASSWORD, NEW_PASSWORD, ada.token]) {
        expect(text).not.toContain(secret)
      }
    }
  })

  test('pages through the events with the real total', async () => {
    const admin = await register(ADMIN_EMAIL)
    const ada = await register(uniqueEmail('ada'))

    await api.as(ada).post(API_ROUTES.account.logoutAll)
    await api.as(admin).post(API_ROUTES.admin.unbanUser(ada.id))

    const countBefore = await countListedEvents()

    const all = await getAudit(admin.token)

    await prisma.db.auditEvent.create({
      data: {
        type: AUDIT_EVENT_TYPE.PASSWORD_CHANGED,
        actorId: ada.id,
        targetId: ada.id,
      },
    })

    const second = await api
      .as(admin)
      .get(`${API_ROUTES.admin.audit}?pageSize=1&page=2`)

    const countAfter = await countListedEvents()

    const { total } = auditEventsResponseSchema.parse(all.body)

    const { events: next, total: nextTotal } = auditEventsResponseSchema.parse(
      second.body,
    )

    expect(next).toHaveLength(1)
    expect(total).toBeGreaterThanOrEqual(countBefore)
    expect(total).toBeLessThanOrEqual(countAfter)
    expect(nextTotal).toBeGreaterThanOrEqual(total)
    expect(nextTotal).toBeLessThanOrEqual(countAfter)
    expect(nextTotal).toBeGreaterThan(next.length)
  })

  test('keeps the events of a deleted workspace and does not list them', async () => {
    const admin = await register(ADMIN_EMAIL)
    const owner = await register(uniqueEmail('owner'))

    const { id: workspaceId } = await createWorkspace(owner, 'Doomed')

    const event = await prisma.db.auditEvent.create({
      data: {
        type: AUDIT_EVENT_TYPE.PASSWORD_CHANGED,
        actorId: owner.id,
        targetId: owner.id,
        workspaceId,
      },
    })

    await prisma.db.workspace.delete({ where: { id: workspaceId } })

    const kept = await prisma.db.auditEvent.findUnique({ where: { id: event.id } })

    const response = await getAudit(admin.token)

    const { events } = auditEventsResponseSchema.parse(response.body)

    expect(kept?.workspaceId).toBe(workspaceId)
    expect(events.map(({ id }) => id)).not.toContain(event.id)
  })

  test('keeps the events of an account that is deleted', async () => {
    const admin = await register(ADMIN_EMAIL)
    const ada = await register(uniqueEmail('ada'))

    await api.as(ada).post(API_ROUTES.account.logoutAll)

    const event = await prisma.db.auditEvent.findFirstOrThrow({
      where: { actorId: ada.id, type: AUDIT_EVENT_TYPE.LOGGED_OUT_EVERYWHERE },
    })

    await prisma.db.user.delete({ where: { id: ada.id } })

    const response = await getAudit(admin.token)

    const { events } = auditEventsResponseSchema.parse(response.body)

    const orphan = events.find(({ id }) => id === event.id)

    expect(orphan).toMatchObject({ actor: null, target: null })
  })

  test('answers 404 to an account that is not the admin', async () => {
    await register(ADMIN_EMAIL)
    const ada = await register(uniqueEmail('ada'))

    const response = await getAudit(ada.token)

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
  })
})
