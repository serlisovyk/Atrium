import type { INestApplication } from '@nestjs/common'
import { io, type Socket } from 'socket.io-client'
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  NOTIFICATION_TYPE,
  notificationCreatedEventSchema,
  SOCKET_EVENT,
  SOCKET_PATH,
  statusesResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import {
  createNotificationEventsHarness,
  deleteQueueKeys,
  queuePrefix,
  WORKER_TIMEOUT_MS,
} from '@tests/support/domain/notification-events'
import { countFor } from '@tests/support/domain/notifications'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createTask } from '@tests/support/integration/tracker'
import type { Session } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@notifications-events-assignments-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const sockets: Socket[] = []

const { deleteTestData, createScene, comment, ofType, waitForCount, stayAt } =
  createNotificationEventsHarness(
    () => app,
    () => api,
    () => prisma,
    EMAIL_DOMAIN,
  )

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

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp(
    { 'queue.prefix': queuePrefix },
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
})
