import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  NOTIFICATION_TYPE,
  NOTIFICATIONS_PAGE_SIZE,
  projectResponseSchema,
  taskResponseSchema,
} from '@atrium/shared'
import { NotificationsService } from '@modules/activity/notifications'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY, USER_NAME, UNKNOWN_ID } from '@tests/support/constants'
import {
  countFor,
  listAs,
  NOTIFICATIONS_PATH,
  READ_ALL_PATH,
  readPath,
  seedNotification,
  UNREAD_COUNT_PATH,
} from '@tests/support/domain/notifications'
import { callAs } from '@tests/support/http/call-as'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@notifications-integration.test'

const MINUTE_MS = 60_000

const MISSING_ID = UNKNOWN_ID

let app: INestApplication
let prisma: PrismaService
let server: App

const { registerUser, createTeam, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function minutesAgo(minutes: number) {
  return new Date(Date.now() - minutes * MINUTE_MS)
}

async function seedMany(userId: string, count: number, createdAt?: Date) {
  const rows = []

  for (let index = 0; index < count; index += 1) {
    const at = createdAt ?? minutesAgo(index + 1)

    rows.push(await seedNotification(prisma, { userId, createdAt: at }))
  }

  return rows
}

async function createScene() {
  const team = await createTeam('Team')

  const projectResponse = await callAs(
    server,
    'post',
    team.owner,
    `${WORKSPACES_PATH}/${team.slug}/projects`,
  ).send({ name: 'Website', key: PROJECT_KEY })

  const taskResponse = await callAs(
    server,
    'post',
    team.owner,
    `${WORKSPACES_PATH}/${team.slug}/projects/${PROJECT_KEY}/tasks`,
  ).send({ title: 'Fix the login' })

  return {
    team,
    project: projectResponseSchema.parse(projectResponse.body).project,
    task: taskResponseSchema.parse(taskResponse.body).task,
  }
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('notifications on PostgreSQL', () => {
  test.each([
    ['get', NOTIFICATIONS_PATH],
    ['get', UNREAD_COUNT_PATH],
    ['post', readPath(MISSING_ID)],
    ['post', READ_ALL_PATH],
  ] as const)('answers 401 to %s %s without a token', async (method, path) => {
    const response = await request(server)[method](path)

    expect(response.status).toBe(401)
  })

  test('shows a published notification with the names, and the counter falls after reading it', async () => {
    const { team, project, task } = await createScene()

    const recipient = await registerUser()

    const notificationsService = app.get(NotificationsService)

    await notificationsService.publish([
      {
        userId: recipient.id,
        type: NOTIFICATION_TYPE.TASK_ASSIGNED,
        actorId: team.owner.id,
        workspaceId: team.id,
        projectId: project.id,
        taskId: task.id,
        data: { commentId: MISSING_ID },
      },
    ])

    const page = await listAs(server, recipient)

    expect(page.nextCursor).toBeNull()
    expect(page.items).toHaveLength(1)

    const id = page.items[0]?.id ?? ''

    expect(page.items[0]).toMatchObject({
      id,
      type: NOTIFICATION_TYPE.TASK_ASSIGNED,
      readAt: null,
      actor: { id: team.owner.id, name: USER_NAME },
      workspace: { id: team.id, slug: team.slug, name: 'Team' },
      project: { id: project.id, key: PROJECT_KEY, name: 'Website' },
      task: { id: task.id, number: task.number, title: 'Fix the login' },
      data: { commentId: MISSING_ID },
    })
    expect(await countFor(server, recipient)).toBe(1)

    const read = await callAs(server, 'post', recipient, readPath(id))

    expect(read.status).toBe(204)
    expect(await countFor(server, recipient)).toBe(0)
  })

  test('shows the new title of a renamed task and none for a task in the trash', async () => {
    const { team, project, task } = await createScene()

    const recipient = await registerUser()

    await seedNotification(prisma, {
      userId: recipient.id,
      workspaceId: team.id,
      projectId: project.id,
      taskId: task.id,
    })
    await prisma.db.task.update({
      where: { id: task.id },
      data: { title: 'Renamed' },
    })

    const renamed = await listAs(server, recipient)

    await prisma.db.task.update({
      where: { id: task.id },
      data: { deletedAt: new Date() },
    })

    const trashed = await listAs(server, recipient)

    expect(renamed.items[0]?.task?.title).toBe('Renamed')
    expect(trashed.items[0]?.task).toBeNull()
    expect(trashed.items[0]?.project?.key).toBe(PROJECT_KEY)
  })

  test('gives null for what a notification does not have and for an actor whose account is gone', async () => {
    const recipient = await registerUser()

    const actor = await registerUser()

    await seedNotification(prisma, { userId: recipient.id })
    await seedNotification(prisma, {
      userId: recipient.id,
      actorId: actor.id,
      createdAt: minutesAgo(5),
    })
    await prisma.db.user.delete({ where: { id: actor.id } })

    const { items } = await listAs(server, recipient)

    expect(items).toHaveLength(2)

    for (const item of items) {
      expect(item).toMatchObject({
        actor: null,
        workspace: null,
        project: null,
        task: null,
        data: {},
      })
    }
  })

  test('lists the newest first and an empty list as an empty page', async () => {
    const recipient = await registerUser()

    const empty = await listAs(server, recipient)

    const old = await seedNotification(prisma, {
      userId: recipient.id,
      createdAt: minutesAgo(30),
    })

    const fresh = await seedNotification(prisma, {
      userId: recipient.id,
      createdAt: minutesAgo(10),
    })

    const { items } = await listAs(server, recipient)

    expect(empty).toEqual({ items: [], nextCursor: null })
    expect(items.map(({ id }) => id)).toEqual([fresh.id, old.id])
  })

  test('cuts the list into pages of 20 by a cursor', async () => {
    const recipient = await registerUser()

    const rows = await seedMany(recipient.id, NOTIFICATIONS_PAGE_SIZE + 5)

    const first = await listAs(server, recipient)

    const second = await listAs(
      server,
      recipient,
      `?cursor=${encodeURIComponent(first.nextCursor ?? '')}`,
    )

    expect(first.items).toHaveLength(NOTIFICATIONS_PAGE_SIZE)
    expect(first.nextCursor).not.toBeNull()
    expect(second.items).toHaveLength(5)
    expect(second.nextCursor).toBeNull()
    expect([...first.items, ...second.items].map(({ id }) => id)).toEqual(
      rows.map(({ id }) => id),
    )
  })

  test('keeps every notification of one moment on one page or the next, none twice', async () => {
    const recipient = await registerUser()

    const moment = minutesAgo(1)

    const rows = await seedMany(recipient.id, NOTIFICATIONS_PAGE_SIZE + 1, moment)

    const first = await listAs(server, recipient)

    const second = await listAs(
      server,
      recipient,
      `?cursor=${encodeURIComponent(first.nextCursor ?? '')}`,
    )

    const ids = [...first.items, ...second.items].map(({ id }) => id)

    expect(second.items).toHaveLength(1)
    expect(new Set(ids).size).toBe(rows.length)
  })

  test('lists only the unread ones with unread=true', async () => {
    const recipient = await registerUser()

    const unread = await seedNotification(prisma, { userId: recipient.id })

    await seedNotification(prisma, {
      userId: recipient.id,
      readAt: new Date(),
      createdAt: minutesAgo(5),
    })

    const { items } = await listAs(server, recipient, '?unread=true')

    expect(items.map(({ id }) => id)).toEqual([unread.id])
  })

  test.each([['?cursor=nonsense'], ['?unread=false'], ['?unread=1']])(
    'answers 400 to %s',
    async (query) => {
      const recipient = await registerUser()

      const response = await callAs(
        server,
        'get',
        recipient,
        NOTIFICATIONS_PATH + query,
      )

      expect(errorResponseSchema.parse(response.body).error.code).toBe(
        'VALIDATION_FAILED',
      )
      expect(response.status).toBe(400)
    },
  )

  test('counts only the unread notifications of the caller', async () => {
    const recipient = await registerUser()

    const other = await registerUser()

    await seedNotification(prisma, { userId: recipient.id })
    await seedNotification(prisma, { userId: recipient.id })
    await seedNotification(prisma, { userId: recipient.id, readAt: new Date() })
    await seedNotification(prisma, { userId: other.id })

    expect(await countFor(server, recipient)).toBe(2)
    expect(await countFor(server, await registerUser())).toBe(0)
  })

  test('reads one notification, keeps the first reading time and answers 204 again', async () => {
    const recipient = await registerUser()

    const { id } = await seedNotification(prisma, { userId: recipient.id })

    const first = await callAs(server, 'post', recipient, readPath(id))

    const firstReadAt = (await prisma.db.notification.findUnique({ where: { id } }))
      ?.readAt

    const second = await callAs(server, 'post', recipient, readPath(id))

    const secondReadAt = (await prisma.db.notification.findUnique({ where: { id } }))
      ?.readAt

    expect(first.status).toBe(204)
    expect(second.status).toBe(204)
    expect(firstReadAt).toBeInstanceOf(Date)
    expect(secondReadAt).toEqual(firstReadAt)
  })

  test('answers 404 to the id of another person and leaves it unread', async () => {
    const owner = await registerUser()

    const other = await registerUser()

    const { id } = await seedNotification(prisma, { userId: owner.id })

    const response = await callAs(server, 'post', other, readPath(id))

    const row = await prisma.db.notification.findUnique({ where: { id } })

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
    expect(row?.readAt).toBeNull()
  })

  test('answers 404 to a missing id and 400 to one that is not a uuid', async () => {
    const recipient = await registerUser()

    const missing = await callAs(server, 'post', recipient, readPath(MISSING_ID))

    const malformed = await callAs(server, 'post', recipient, readPath('x'))

    expect(missing.status).toBe(404)
    expect(malformed.status).toBe(400)
  })

  test('does not show a notification to another person', async () => {
    const owner = await registerUser()

    const other = await registerUser()

    await seedNotification(prisma, { userId: owner.id })

    expect(await listAs(server, other)).toEqual({ items: [], nextCursor: null })
  })

  test('reads all the notifications of the caller and no one else', async () => {
    const recipient = await registerUser()

    const other = await registerUser()

    await seedMany(recipient.id, 3)
    await seedNotification(prisma, { userId: other.id })

    const response = await callAs(server, 'post', recipient, READ_ALL_PATH)

    const again = await callAs(server, 'post', recipient, READ_ALL_PATH)

    expect(response.status).toBe(204)
    expect(again.status).toBe(204)
    expect(await countFor(server, recipient)).toBe(0)
    expect(await countFor(server, other)).toBe(1)
    expect((await listAs(server, recipient)).items).toHaveLength(3)
  })
})
