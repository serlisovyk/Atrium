import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { io, type Socket } from 'socket.io-client'
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  createInviteResponseSchema,
  NOTIFICATION_TYPE,
  notificationCreatedEventSchema,
  SOCKET_EVENT,
  SOCKET_PATH,
  statusesResponseSchema,
  WORKSPACE_ROLE,
  type NotificationType,
} from '@atrium/shared'
import { NotificationsQueueService } from '@modules/activity/notifications/queue'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createRedisService } from '@tests/support/app/create-redis-service'
import { PROJECT_KEY } from '@tests/support/constants'
import { countFor, listAs } from '@tests/support/domain/notifications'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject, createTask } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@notifications-events-integration.test'

const WORKER_TIMEOUT_MS = 15_000

const SETTLE_MS = 700

const OTHER_KEY = 'OPS'

const prefix = `atrium-test-${randomUUID()}`

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const sockets: Socket[] = []

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => api,
    () => prisma,
    EMAIL_DOMAIN,
  )

interface Scene {
  team: Team
  admin: Session
  bob: Session
  carol: Session
  guest: Session
  projectId: string
}

async function createScene(): Promise<Scene> {
  const team = await createTeam('Team')

  const project = await createProject(api, team, PROJECT_KEY)

  await createProject(api, team, OTHER_KEY)

  return {
    team,
    projectId: project.id,
    admin: await addMember(team, ADMIN),
    bob: await addMember(team, MEMBER),
    carol: await addMember(team, MEMBER),
    guest: await addMember(team, GUEST),
  }
}

function comment(scene: Scene, as: Session, number: number, body = 'Looks good') {
  return api
    .as(as)
    .post(API_ROUTES.workspace(scene.team.slug).project().task(number).comments(), {
      body,
    })
}

async function ofType(session: Session, type: NotificationType) {
  const { items } = await listAs(api, session)

  return items.filter((item) => item.type === type)
}

async function waitForCount(session: Session, count: number) {
  await vi.waitFor(async () => expect(await countFor(api, session)).toBe(count), {
    timeout: WORKER_TIMEOUT_MS,
  })
}

async function stayAt(session: Session, count: number) {
  await new Promise((resolve) => setTimeout(resolve, SETTLE_MS))

  expect(await countFor(api, session)).toBe(count)
}

async function connect(session: Session) {
  const socket = io(await app.getUrl(), {
    path: SOCKET_PATH,
    auth: { token: session.token },
    transports: ['websocket'],
    reconnection: false,
    forceNew: true,
  })

  sockets.push(socket)

  await new Promise((resolve, reject) => {
    socket.once('connect', () => resolve(undefined))
    socket.once('connect_error', reject)
  })

  return socket
}

function listenTo(socket: Socket) {
  const events: unknown[] = []

  socket.on(SOCKET_EVENT.NOTIFICATION_CREATED, (payload: unknown) =>
    events.push(payload),
  )

  return events
}

async function deleteQueueKeys(): Promise<void> {
  const redis = createRedisService(process.env.REDIS_URL ?? '')

  try {
    const keys = await redis.keys(`${prefix}:*`)

    if (keys.length > 0) await redis.del(...keys)
  } finally {
    redis.onModuleDestroy()
  }
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp(
    { 'queue.prefix': prefix },
    { hasQueues: true },
  ))
})

afterEach(() => {
  for (const socket of sockets.splice(0)) socket.disconnect()
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
  await deleteQueueKeys()
})

describe('notifications made from the events, through the queue and the worker', () => {
  test(
    'an assignment tells the assignee at once on the open tab and the actor nothing',
    async () => {
      const scene = await createScene()

      const task = await createTask(api, scene.team, scene.team.owner)

      const bobSocket = await connect(scene.bob)

      const ownerSocket = await connect(scene.team.owner)

      const bobEvents = listenTo(bobSocket)

      const ownerEvents = listenTo(ownerSocket)

      await api
        .as(scene.team.owner)
        .patch(
          API_ROUTES.workspace(scene.team.slug).project().task(task.number).root,
          {
            assigneeId: scene.bob.id,
          },
        )

      await waitForCount(scene.bob, 1)

      const [assigned] = await ofType(scene.bob, NOTIFICATION_TYPE.TASK_ASSIGNED)

      expect(assigned).toMatchObject({
        actor: { id: scene.team.owner.id },
        workspace: { id: scene.team.id },
        project: { id: scene.projectId },
        task: { id: task.id },
        data: { count: 1 },
      })
      await vi.waitFor(() => expect(bobEvents).toHaveLength(1))
      expect(notificationCreatedEventSchema.parse(bobEvents[0])).toEqual({
        id: assigned?.id,
        type: NOTIFICATION_TYPE.TASK_ASSIGNED,
      })
      expect(ownerEvents).toEqual([])
      await stayAt(scene.team.owner, 0)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'a task created with an assignee tells them, and one assigned to oneself tells nobody',
    async () => {
      const scene = await createScene()

      await createTask(api, scene.team, scene.team.owner, {
        assigneeId: scene.bob.id,
      })
      await createTask(api, scene.team, scene.carol, {
        assigneeId: scene.carol.id,
      })

      await waitForCount(scene.bob, 1)
      await stayAt(scene.carol, 0)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'a comment tells the assignee and the creator once each, the author nothing, and a second one collapses',
    async () => {
      const scene = await createScene()

      const task = await createTask(api, scene.team, scene.team.owner)

      await api
        .as(scene.team.owner)
        .patch(
          API_ROUTES.workspace(scene.team.slug).project().task(task.number).root,
          {
            assigneeId: scene.bob.id,
          },
        )
      await waitForCount(scene.bob, 1)

      await comment(scene, scene.carol, task.number, 'First')

      await waitForCount(scene.bob, 2)
      await waitForCount(scene.team.owner, 1)

      await comment(scene, scene.carol, task.number, 'Second')

      await vi.waitFor(
        async () => {
          const [collapsed] = await ofType(
            scene.bob,
            NOTIFICATION_TYPE.TASK_COMMENTED,
          )

          expect(collapsed?.data).toMatchObject({ count: 2 })
        },
        { timeout: WORKER_TIMEOUT_MS },
      )

      const commented = await ofType(scene.bob, NOTIFICATION_TYPE.TASK_COMMENTED)

      expect(commented).toHaveLength(1)
      expect(commented[0]?.actor).toMatchObject({ id: scene.carol.id })
      expect(await countFor(api, scene.bob)).toBe(2)
      expect(await countFor(api, scene.team.owner)).toBe(1)
      await stayAt(scene.carol, 0)
    },
    WORKER_TIMEOUT_MS * 3,
  )

  test(
    'a move to another column tells the assignee about the new status, the mover nothing',
    async () => {
      const scene = await createScene()

      const task = await createTask(api, scene.team, scene.team.owner, {
        assigneeId: scene.bob.id,
      })

      await waitForCount(scene.bob, 1)

      const response = await api
        .as(scene.team.owner)
        .get(API_ROUTES.workspace(scene.team.slug).project(PROJECT_KEY).statuses())

      const statuses = statusesResponseSchema.parse(response.body).statuses

      const target = statuses.find(({ id }) => id !== task.statusId)

      await api
        .as(scene.team.owner)
        .post(
          API_ROUTES.workspace(scene.team.slug).project().task(task.number).move,
          {
            statusId: target?.id,
          },
        )

      await waitForCount(scene.bob, 2)

      const [changed] = await ofType(
        scene.bob,
        NOTIFICATION_TYPE.TASK_STATUS_CHANGED,
      )

      expect(changed?.data).toMatchObject({ count: 1, statusId: target?.id })
      expect(
        await ofType(scene.team.owner, NOTIFICATION_TYPE.TASK_STATUS_CHANGED),
      ).toEqual([])
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'a guest who is not in the project does not hear about its task, even as its creator',
    async () => {
      const scene = await createScene()

      const task = await createTask(api, scene.team, scene.team.owner)

      await prisma.db.task.update({
        where: { id: task.id },
        data: { creatorId: scene.guest.id },
      })

      await comment(scene, scene.carol, task.number)

      await waitForCount(scene.bob, 0)
      await stayAt(scene.guest, 0)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'a task trashed before the job runs makes no notification',
    async () => {
      const scene = await createScene()

      const task = await createTask(api, scene.team, scene.team.owner, {
        assigneeId: scene.bob.id,
      })

      await waitForCount(scene.bob, 1)

      await prisma.db.task.update({
        where: { id: task.id },
        data: { deletedAt: new Date() },
      })

      app.get(NotificationsQueueService).enqueue(
        NOTIFICATION_TYPE.TASK_COMMENTED,
        {
          taskId: task.id,
          actorId: scene.carol.id,
          commentId: randomUUID(),
          mentionedIds: [],
        },
        [randomUUID()],
      )

      await stayAt(scene.bob, 1)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'the same event queued twice makes one notification',
    async () => {
      const scene = await createScene()

      const task = await createTask(api, scene.team, scene.team.owner, {
        assigneeId: scene.bob.id,
      })

      await waitForCount(scene.bob, 1)

      const queue = app.get(NotificationsQueueService)

      const data = {
        taskId: task.id,
        actorId: scene.carol.id,
        commentId: randomUUID(),
        mentionedIds: [],
      }

      queue.enqueue(NOTIFICATION_TYPE.TASK_COMMENTED, data, [data.commentId])
      queue.enqueue(NOTIFICATION_TYPE.TASK_COMMENTED, data, [data.commentId])

      await waitForCount(scene.bob, 2)
      await stayAt(scene.bob, 2)
      expect(
        (await ofType(scene.bob, NOTIFICATION_TYPE.TASK_COMMENTED))[0]?.data,
      ).toMatchObject({
        count: 1,
      })
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'an added guest is told, the person who added them is not',
    async () => {
      const scene = await createScene()

      await api
        .as(scene.team.owner)
        .post(API_ROUTES.workspace(scene.team.slug).project(OTHER_KEY).guests(), {
          userId: scene.guest.id,
        })

      await waitForCount(scene.guest, 1)

      const [added] = await ofType(
        scene.guest,
        NOTIFICATION_TYPE.PROJECT_GUEST_ADDED,
      )

      expect(added).toMatchObject({
        actor: { id: scene.team.owner.id },
        project: { key: OTHER_KEY },
        task: null,
      })
      await stayAt(scene.team.owner, 0)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'an accepted invite tells the owner and the admin, not a member, not the person who joined',
    async () => {
      const scene = await createScene()

      const invite = await api
        .as(scene.team.owner)
        .post(API_ROUTES.workspace(scene.team.slug).invites(), { role: MEMBER })

      const { token } = createInviteResponseSchema.parse(invite.body)

      const joiner = await registerUser()

      await api.as(joiner).post(API_ROUTES.invites.accept(token))

      await waitForCount(scene.team.owner, 1)
      await waitForCount(scene.admin, 1)

      const [accepted] = await ofType(scene.admin, NOTIFICATION_TYPE.INVITE_ACCEPTED)

      expect(accepted).toMatchObject({
        actor: { id: joiner.id },
        workspace: { id: scene.team.id },
        data: { role: MEMBER },
      })
      await stayAt(scene.bob, 0)
      await stayAt(joiner, 0)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'a watcher who is not the assignee or the creator hears about a comment, and no longer after they stop watching',
    async () => {
      const scene = await createScene()

      const task = await createTask(api, scene.team, scene.team.owner)

      await api
        .as(scene.carol)
        .put(API_ROUTES.workspace(scene.team.slug).project().task(task.number).watch)
      await comment(scene, scene.bob, task.number, 'First')

      await waitForCount(scene.carol, 1)
      await waitForCount(scene.team.owner, 1)

      await api
        .as(scene.carol)
        .delete(
          API_ROUTES.workspace(scene.team.slug).project().task(task.number).watch,
        )
      await comment(scene, scene.bob, task.number, 'Second')

      await vi.waitFor(
        async () => {
          const [collapsed] = await ofType(
            scene.team.owner,
            NOTIFICATION_TYPE.TASK_COMMENTED,
          )

          expect(collapsed?.data).toMatchObject({ count: 2 })
        },
        { timeout: WORKER_TIMEOUT_MS },
      )

      const [seen] = await ofType(scene.carol, NOTIFICATION_TYPE.TASK_COMMENTED)

      expect(seen?.data).toMatchObject({ count: 1 })
    },
    WORKER_TIMEOUT_MS * 3,
  )

  test(
    'an assignee who stopped watching still hears about the assignment and not about the comments',
    async () => {
      const scene = await createScene()

      const task = await createTask(api, scene.team, scene.team.owner)

      await api
        .as(scene.bob)
        .delete(
          API_ROUTES.workspace(scene.team.slug).project().task(task.number).watch,
        )
      await api
        .as(scene.team.owner)
        .patch(
          API_ROUTES.workspace(scene.team.slug).project().task(task.number).root,
          { assigneeId: scene.bob.id },
        )

      await waitForCount(scene.bob, 1)
      await comment(scene, scene.carol, task.number)
      await waitForCount(scene.team.owner, 1)

      expect(await ofType(scene.bob, NOTIFICATION_TYPE.TASK_COMMENTED)).toEqual([])
      await stayAt(scene.bob, 1)
    },
    WORKER_TIMEOUT_MS * 3,
  )
})
