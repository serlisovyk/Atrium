import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  FIELD_ERROR_CODE,
  NOTIFICATION_TYPE,
  notificationPreferencesResponseSchema,
  type NotificationType,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import {
  preferencesOf,
  putPreferences,
  turnOff,
} from '@tests/support/domain/notification-preferences'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'

const { TASK_STATUS_CHANGED, COMMENT_MENTION, INVITE_ACCEPTED } = NOTIFICATION_TYPE

const EMAIL_DOMAIN = '@notification-preferences-integration.test'

const ALL_TYPES = Object.values(NOTIFICATION_TYPE)

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { registerUser, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

function disabledTypes(items: { type: NotificationType; enabled: boolean }[]) {
  return items.filter(({ enabled }) => !enabled).map(({ type }) => type)
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('GET /api/v1/account/notification-preferences on PostgreSQL', () => {
  test('lists every type, all enabled, for a user who changed nothing', async () => {
    const user = await registerUser()

    const items = await preferencesOf(api, user)

    expect(items.map(({ type }) => type)).toEqual(ALL_TYPES)
    expect(disabledTypes(items)).toEqual([])
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.get(
      API_ROUTES.account.notificationPreferences,
    )

    expect(response.status).toBe(401)
  })
})

describe('PUT /api/v1/account/notification-preferences on PostgreSQL', () => {
  test('stores the disabled types and answers the whole list as GET does', async () => {
    const user = await registerUser()

    const response = await putPreferences(api, user, {
      items: [
        { type: TASK_STATUS_CHANGED, enabled: false },
        { type: COMMENT_MENTION, enabled: true },
        { type: INVITE_ACCEPTED, enabled: false },
      ],
    })

    expect(response.status).toBe(200)

    const { items } = notificationPreferencesResponseSchema.parse(response.body)

    expect(items.map(({ type }) => type)).toEqual(ALL_TYPES)
    expect(disabledTypes(items)).toEqual([TASK_STATUS_CHANGED, INVITE_ACCEPTED])
    expect(await preferencesOf(api, user)).toEqual(items)

    const rows = await prisma.db.notificationPreference.findMany({
      where: { userId: user.id },
    })

    expect(rows.map(({ type }) => type).toSorted()).toEqual(
      [TASK_STATUS_CHANGED, INVITE_ACCEPTED].toSorted(),
    )
  })

  test('replaces the list: a type left out or sent enabled is on again', async () => {
    const user = await registerUser()

    await turnOff(api, user, TASK_STATUS_CHANGED, COMMENT_MENTION)
    await turnOff(api, user, INVITE_ACCEPTED)

    expect(disabledTypes(await preferencesOf(api, user))).toEqual([INVITE_ACCEPTED])

    await putPreferences(api, user, { items: [] })

    expect(disabledTypes(await preferencesOf(api, user))).toEqual([])
  })

  test('gives the same answer when the same body is sent twice', async () => {
    const user = await registerUser()

    await turnOff(api, user, TASK_STATUS_CHANGED)

    const second = await turnOff(api, user, TASK_STATUS_CHANGED)

    expect(second.status).toBe(200)
    expect(disabledTypes(await preferencesOf(api, user))).toEqual([
      TASK_STATUS_CHANGED,
    ])
  })

  test('keeps the preferences of each user apart', async () => {
    const ada = await registerUser()

    const bob = await registerUser()

    await turnOff(api, ada, TASK_STATUS_CHANGED)

    expect(disabledTypes(await preferencesOf(api, bob))).toEqual([])
  })

  test.each([
    ['an unknown type', { items: [{ type: 'weekly_digest', enabled: false }] }],
    [
      'a type listed twice',
      {
        items: [
          { type: TASK_STATUS_CHANGED, enabled: false },
          { type: TASK_STATUS_CHANGED, enabled: true },
        ],
      },
    ],
    [
      'a flag that is not a boolean',
      { items: [{ type: COMMENT_MENTION, enabled: 'no' }] },
    ],
    ['no items', {}],
  ])('answers 400 and saves nothing for %s', async (_name, body) => {
    const user = await registerUser()

    await turnOff(api, user, INVITE_ACCEPTED)

    const response = await putPreferences(api, user, body)

    expect(response.status).toBe(400)
    expect(response.body).toMatchObject({ error: { code: expect.any(String) } })
    expect(disabledTypes(await preferencesOf(api, user))).toEqual([INVITE_ACCEPTED])
  })

  test('names the field of an unknown type in details', async () => {
    const user = await registerUser()

    const response = await putPreferences(api, user, {
      items: [{ type: 'weekly_digest', enabled: false }],
    })

    expect(response.body).toMatchObject({
      error: { details: { 'items.0.type': FIELD_ERROR_CODE.INVALID } },
    })
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.put(
      API_ROUTES.account.notificationPreferences,
      { items: [] },
    )

    expect(response.status).toBe(401)
  })
})
