import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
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
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import { REGISTER_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@audit-integration.test'

const ADMIN_EMAIL = `admin${EMAIL_DOMAIN}`

vi.hoisted(() => {
  vi.stubEnv('ADMIN_EMAILS', 'admin@audit-integration.test')
})

const AUDIT_PATH = '/api/v1/admin/audit'

const MAX_PAGE_SIZE = 100

let app: INestApplication
let prisma: PrismaService
let server: App

const { createWorkspace, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

async function register(email: string) {
  const response = await request(server)
    .post(REGISTER_PATH)
    .send({ email, name: USER_NAME, password: PASSWORD })

  const { accessToken, user } = authResponseSchema.parse(response.body)

  return { token: accessToken, id: user.id }
}

function postAs(token: string, path: string, body?: object) {
  return request(server)
    .post(path)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

function countListedEvents() {
  return prisma.db.auditEvent.count({ where: { workspaceId: null } })
}

function getAudit(token: string, query = '') {
  return request(server)
    .get(`${AUDIT_PATH}?pageSize=${MAX_PAGE_SIZE}${query}`)
    .set('Authorization', `Bearer ${token}`)
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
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
    const ada = await register(`ada-${crypto.randomUUID()}${EMAIL_DOMAIN}`)

    await postAs(ada.token, '/api/v1/account/password', {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    })
    await postAs(ada.token, '/api/v1/account/logout-all')

    await postAs(admin.token, `/api/v1/admin/users/${ada.id}/ban`, {
      reason: 'Spam',
    })
    await postAs(admin.token, `/api/v1/admin/users/${ada.id}/unban`)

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
    const ada = await register(`ada-${crypto.randomUUID()}${EMAIL_DOMAIN}`)

    const link = await postAs(
      admin.token,
      `/api/v1/admin/users/${ada.id}/reset-link`,
    )

    const { token } = passwordResetLinkResponseSchema.parse(link.body)

    await request(server)
      .post(`/api/v1/password-reset/${token}`)
      .send({ password: NEW_PASSWORD })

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
    const ada = await register(`ada-${crypto.randomUUID()}${EMAIL_DOMAIN}`)

    await postAs(ada.token, '/api/v1/account/password', {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    })
    await postAs(admin.token, `/api/v1/admin/users/${ada.id}/ban`, {
      reason: 'Spam',
    })

    const stored = await prisma.db.auditEvent.findMany({
      where: { targetId: ada.id },
    })

    const response = await getAudit(admin.token)

    for (const text of [JSON.stringify(stored), response.text]) {
      for (const secret of [PASSWORD, NEW_PASSWORD, ada.token]) {
        expect(text).not.toContain(secret)
      }
    }
  })

  test('pages through the events with the real total', async () => {
    const admin = await register(ADMIN_EMAIL)
    const ada = await register(`ada-${crypto.randomUUID()}${EMAIL_DOMAIN}`)

    await postAs(ada.token, '/api/v1/account/logout-all')
    await postAs(admin.token, `/api/v1/admin/users/${ada.id}/unban`)

    const countBefore = await countListedEvents()

    const all = await getAudit(admin.token)

    await prisma.db.auditEvent.create({
      data: {
        type: AUDIT_EVENT_TYPE.PASSWORD_CHANGED,
        actorId: ada.id,
        targetId: ada.id,
      },
    })

    const second = await request(server)
      .get(`${AUDIT_PATH}?pageSize=1&page=2`)
      .set('Authorization', `Bearer ${admin.token}`)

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
    const owner = await register(`owner-${crypto.randomUUID()}${EMAIL_DOMAIN}`)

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
    const ada = await register(`ada-${crypto.randomUUID()}${EMAIL_DOMAIN}`)

    await postAs(ada.token, '/api/v1/account/logout-all')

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
    const ada = await register(`ada-${crypto.randomUUID()}${EMAIL_DOMAIN}`)

    const response = await getAudit(ada.token)

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
  })
})
