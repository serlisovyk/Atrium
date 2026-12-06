import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  auditEventsResponseSchema,
  authResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import {
  createIntegrationApp,
  createIntegrationHelpers,
  throttlerStorage,
} from '../support/integration'
import { PASSWORD, REGISTER_PATH } from '../support/requests'

const EMAIL_DOMAIN = '@audit-integration.test'

const ADMIN_EMAIL = `admin${EMAIL_DOMAIN}`

vi.hoisted(() => {
  vi.stubEnv('ADMIN_EMAIL', 'admin@audit-integration.test')
})

const AUDIT_PATH = '/api/v1/admin/audit'

const NEW_PASSWORD = 'battery staple correct'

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
    .send({ email, name: 'Ada Lovelace', password: PASSWORD })

  const { accessToken, user } = authResponseSchema.parse(response.body)

  return { token: accessToken, id: user.id }
}

function postAs(token: string, path: string, body?: object) {
  return request(server)
    .post(path)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

function getAudit(token: string, query = '') {
  return request(server)
    .get(`${AUDIT_PATH}?pageSize=${MAX_PAGE_SIZE}${query}`)
    .set('Authorization', `Bearer ${token}`)
}

async function deleteTestEvents() {
  const users = await prisma.user.findMany({
    where: { email: { endsWith: EMAIL_DOMAIN } },
    select: { id: true },
  })

  const ids = users.map(({ id }) => id)

  await prisma.auditEvent.deleteMany({
    where: { OR: [{ actorId: { in: ids } }, { targetId: { in: ids } }] },
  })
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

beforeEach(async () => {
  throttlerStorage.onApplicationShutdown()
  await deleteTestEvents()
  await deleteTestData()
})

afterAll(async () => {
  await deleteTestEvents()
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
    expect(adaEvents[0]?.target).toMatchObject({ id: ada.id, name: 'Ada Lovelace' })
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

    const stored = await prisma.auditEvent.findMany({ where: { targetId: ada.id } })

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

    const all = await getAudit(admin.token)
    const second = await request(server)
      .get(`${AUDIT_PATH}?pageSize=1&page=2`)
      .set('Authorization', `Bearer ${admin.token}`)

    const { events: listed, total } = auditEventsResponseSchema.parse(all.body)

    const { events: next, total: nextTotal } = auditEventsResponseSchema.parse(
      second.body,
    )

    expect(next.map(({ id }) => id)).toEqual([listed[1]?.id])
    expect(nextTotal).toBe(total)
  })

  test('keeps the events of a deleted workspace and does not list them', async () => {
    const admin = await register(ADMIN_EMAIL)
    const owner = await register(`owner-${crypto.randomUUID()}${EMAIL_DOMAIN}`)

    const { id: workspaceId } = await createWorkspace(owner, 'Doomed')

    const event = await prisma.auditEvent.create({
      data: {
        type: AUDIT_EVENT_TYPE.PASSWORD_CHANGED,
        actorId: owner.id,
        targetId: owner.id,
        workspaceId,
      },
    })

    await prisma.workspace.delete({ where: { id: workspaceId } })

    const kept = await prisma.auditEvent.findUnique({ where: { id: event.id } })

    const response = await getAudit(admin.token)

    const { events } = auditEventsResponseSchema.parse(response.body)

    expect(kept?.workspaceId).toBe(workspaceId)
    expect(events.map(({ id }) => id)).not.toContain(event.id)
  })

  test('keeps the events of an account that is deleted', async () => {
    const admin = await register(ADMIN_EMAIL)
    const ada = await register(`ada-${crypto.randomUUID()}${EMAIL_DOMAIN}`)

    await postAs(ada.token, '/api/v1/account/logout-all')

    await prisma.user.delete({ where: { id: ada.id } })

    const response = await getAudit(admin.token)

    const { events } = auditEventsResponseSchema.parse(response.body)

    const orphan = events.find(({ type }) => type === 'logged_out_everywhere')

    expect(orphan).toMatchObject({ actor: null, target: null })
  })

  test('answers 404 to an account that is not the admin', async () => {
    await register(ADMIN_EMAIL)
    const ada = await register(`ada-${crypto.randomUUID()}${EMAIL_DOMAIN}`)

    const response = await getAudit(ada.token)

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('NOT_FOUND')
  })
})
