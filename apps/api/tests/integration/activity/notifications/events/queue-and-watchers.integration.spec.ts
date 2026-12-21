import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  createInviteResponseSchema,
  NOTIFICATION_TYPE,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { NotificationsQueueService } from '@modules/activity/notifications/queue'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import {
  createNotificationEventsHarness,
  deleteQueueKeys,
  OTHER_KEY,
  queuePrefix,
  WORKER_TIMEOUT_MS,
} from '@tests/support/domain/notification-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createTask } from '@tests/support/integration/tracker'

const { MEMBER } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@notifications-events-queue-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const {
  registerUser,
  deleteTestData,
  createScene,
  comment,
  ofType,
  waitForCount,
  stayAt,
} = createNotificationEventsHarness(
  () => app,
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp(
    { 'queue.prefix': queuePrefix },
    { hasQueues: true },
  ))
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
  await deleteQueueKeys()
})

describe('notifications made from the events, through the queue and the worker', () => {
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
