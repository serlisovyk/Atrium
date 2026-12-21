import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  NOTIFICATION_TYPE,
  projectResponseSchema,
  taskResponseSchema,
} from '@atrium/shared'
import { NotificationsService } from '@modules/activity/notifications'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { countFor, listAs } from '@tests/support/domain/notifications'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  startQueryCounter,
  type QueryCounter,
} from '@tests/support/integration/query-count'
import type { Session, Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@notifications-publish-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let notificationsService: NotificationsService
let queries: QueryCounter

const { registerUser, createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function createScene() {
  const team = await createTeam('Team')

  const projectResponse = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).projects, {
      name: 'Website',
      key: PROJECT_KEY,
    })

  const tasks = []

  for (const title of ['Fix the login', 'Fix the logout']) {
    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project(PROJECT_KEY).tasks(), {
        title,
      })

    tasks.push(taskResponseSchema.parse(response.body).task)
  }

  return {
    team,
    project: projectResponseSchema.parse(projectResponse.body).project,
    tasks,
  }
}

function commentOn(
  team: Team,
  projectId: string,
  taskId: string,
  userId: string,
  actorId: string,
  commentId: string,
) {
  return {
    userId,
    type: NOTIFICATION_TYPE.TASK_COMMENTED,
    actorId,
    workspaceId: team.id,
    projectId,
    taskId,
    data: { commentId },
  }
}

async function publishComments(
  scene: Awaited<ReturnType<typeof createScene>>,
  taskIndex: number,
  recipients: Session[],
  actor: Session,
  commentId: string,
) {
  const { team, project, tasks } = scene

  const task = tasks[taskIndex]

  await notificationsService.publish(
    recipients.map(({ id }) =>
      commentOn(team, project.id, task?.id ?? '', id, actor.id, commentId),
    ),
  )
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
  notificationsService = app.get(NotificationsService)
  queries = await startQueryCounter()
})

afterAll(async () => {
  queries.stop()
  await deleteTestData()
  await app.close()
})

describe('NotificationsService.publish on PostgreSQL', () => {
  test('adds one unread row per recipient, with the count of one', async () => {
    const scene = await createScene()

    const [first, second] = [await registerUser(), await registerUser()]

    await publishComments(scene, 0, [first, second], scene.team.owner, 'c1')

    for (const recipient of [first, second]) {
      const { items } = await listAs(api, recipient)

      expect(items).toHaveLength(1)
      expect(items[0]).toMatchObject({
        type: NOTIFICATION_TYPE.TASK_COMMENTED,
        readAt: null,
        actor: { id: scene.team.owner.id },
        data: { count: 1, commentId: 'c1' },
      })
      expect(await countFor(api, recipient)).toBe(1)
    }
  })

  test('collapses a series into the unread row: one row, the count, the last actor, the newest time, the counter unchanged', async () => {
    const scene = await createScene()

    const recipient = await registerUser()

    const other = await registerUser()

    await publishComments(scene, 0, [recipient], scene.team.owner, 'c1')

    const [before] = (await listAs(api, recipient)).items

    await publishComments(scene, 0, [recipient], other, 'c2')
    await publishComments(scene, 0, [recipient], other, 'c3')

    const { items } = await listAs(api, recipient)

    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({
      id: before?.id,
      actor: { id: other.id },
      data: { count: 3, commentId: 'c3' },
    })
    expect(Date.parse(items[0]?.createdAt ?? '')).toBeGreaterThan(
      Date.parse(before?.createdAt ?? ''),
    )
    expect(await countFor(api, recipient)).toBe(1)
  })

  test('collapses for the recipients who have an unread row and adds a row for the others, in one publish', async () => {
    const scene = await createScene()

    const [old, fresh] = [await registerUser(), await registerUser()]

    await publishComments(scene, 0, [old], scene.team.owner, 'c1')
    await publishComments(scene, 0, [old, fresh], scene.team.owner, 'c2')

    expect((await listAs(api, old)).items).toHaveLength(1)
    expect((await listAs(api, old)).items[0]?.data).toMatchObject({ count: 2 })
    expect((await listAs(api, fresh)).items[0]?.data).toMatchObject({ count: 1 })
  })

  test('never reuses a read notification: the next event adds a row', async () => {
    const scene = await createScene()

    const recipient = await registerUser()

    await publishComments(scene, 0, [recipient], scene.team.owner, 'c1')
    await api.as(recipient).post(API_ROUTES.notifications.readAll)
    await publishComments(scene, 0, [recipient], scene.team.owner, 'c2')

    const { items } = await listAs(api, recipient)

    expect(items).toHaveLength(2)
    expect(items[0]).toMatchObject({
      readAt: null,
      data: { count: 1, commentId: 'c2' },
    })
    expect(items[1]?.readAt).not.toBeNull()
    expect(await countFor(api, recipient)).toBe(1)
  })

  test('keeps the notifications of another task and of another type apart', async () => {
    const scene = await createScene()

    const recipient = await registerUser()

    const { team, project, tasks } = scene

    await publishComments(scene, 0, [recipient], team.owner, 'c1')
    await publishComments(scene, 1, [recipient], team.owner, 'c2')
    await notificationsService.publish([
      {
        userId: recipient.id,
        type: NOTIFICATION_TYPE.TASK_ASSIGNED,
        actorId: team.owner.id,
        workspaceId: team.id,
        projectId: project.id,
        taskId: tasks[0]?.id ?? '',
      },
    ])

    expect((await listAs(api, recipient)).items).toHaveLength(3)
    expect(await countFor(api, recipient)).toBe(3)
  })

  test('collapses any number of groups in the same number of queries', async () => {
    const scene = await createScene()

    const { team, project, tasks } = scene

    const recipient = await registerUser()

    const [first, second] = tasks.map(({ id }) => id)

    const assigned = (taskId: string | undefined) => ({
      ...commentOn(team, project.id, taskId ?? '', recipient.id, team.owner.id, 'c'),
      type: NOTIFICATION_TYPE.TASK_ASSIGNED,
      data: {},
    })

    await publishComments(scene, 0, [recipient], team.owner, 'c1')

    queries.reset()
    await publishComments(scene, 0, [recipient], team.owner, 'c2')

    const forOneGroup = queries.count()

    await publishComments(scene, 1, [recipient], team.owner, 'c1')
    await notificationsService.publish([assigned(first)])

    queries.reset()
    await notificationsService.publish([
      commentOn(team, project.id, first ?? '', recipient.id, team.owner.id, 'c3'),
      commentOn(team, project.id, second ?? '', recipient.id, team.owner.id, 'c3'),
      assigned(first),
    ])

    const forThreeGroups = queries.count()

    const { items } = await listAs(api, recipient)

    expect(items).toHaveLength(3)
    expect(items.map(({ data }) => data)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ count: 3, commentId: 'c3' }),
        expect.objectContaining({ count: 2, commentId: 'c3' }),
        expect.objectContaining({ count: 2 }),
      ]),
    )
    expect(forThreeGroups).toBe(forOneGroup)
  })

  test('collapses nothing for a notification without a task', async () => {
    const scene = await createScene()

    const recipient = await registerUser()

    const joined = {
      userId: recipient.id,
      type: NOTIFICATION_TYPE.INVITE_ACCEPTED,
      actorId: scene.team.owner.id,
      workspaceId: scene.team.id,
      data: { role: 'member' },
    }

    await notificationsService.publish([joined])
    await notificationsService.publish([joined])

    const { items } = await listAs(api, recipient)

    expect(items).toHaveLength(2)
    expect(items[0]?.data).toEqual({ role: 'member' })
  })
})
