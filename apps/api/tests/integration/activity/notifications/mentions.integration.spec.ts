import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  formatMention,
  NOTIFICATION_TYPE,
  taskCommentResponseSchema,
  WORKSPACE_ROLE,
  type NotificationType,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createRedisService } from '@tests/support/app/create-redis-service'
import { waitForNotifyQueueIdle } from '@tests/support/domain/notification-events'
import { countFor, listAs } from '@tests/support/domain/notifications'
import { watchRowOf } from '@tests/support/domain/watchers'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  addGuest,
  createProject,
  createTask,
} from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@notifications-mentions-integration.test'

const WORKER_TIMEOUT_MS = 15_000

const OTHER_KEY = 'OPS'

const prefix = `atrium-test-${randomUUID()}`

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => api,
    () => prisma,
    EMAIL_DOMAIN,
  )

function mention({ id }: Session) {
  return formatMention(id, 'Somebody')
}

async function createScene() {
  const team = await createTeam('Team')

  await createProject(api, team)
  await createProject(api, team, OTHER_KEY)

  const scene = {
    team,
    bob: await addMember(team, MEMBER),
    carol: await addMember(team, MEMBER),
    dave: await addMember(team, MEMBER),
    guest: await addMember(team, GUEST),
    otherGuest: await addMember(team, GUEST),
    stranger: await registerUser(),
  }

  await addGuest(api, team, scene.guest)
  await addGuest(api, team, scene.otherGuest, OTHER_KEY)

  const task = await createTask(api, team, team.owner)

  return { ...scene, task }
}

async function post(team: Team, number: number, actor: Session, body: string) {
  const response = await api
    .as(actor)
    .post(API_ROUTES.workspace(team.slug).project().task(number).comments(), {
      body,
    })

  return taskCommentResponseSchema.parse(response.body).comment
}

function edit(
  team: Team,
  number: number,
  actor: Session,
  commentId: string,
  body: string,
) {
  return api
    .as(actor)
    .patch(
      API_ROUTES.workspace(team.slug).project().task(number).comments(commentId),
      {
        body,
      },
    )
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
  await waitForNotifyQueueIdle(app)

  expect(await countFor(api, session)).toBe(count)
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

afterAll(async () => {
  await deleteTestData()
  await app.close()
  await deleteQueueKeys()
})

describe('mentions in comments, through the queue and the worker', () => {
  test(
    'a mention tells the person, a watcher who is not mentioned hears a plain comment, the author nothing',
    async () => {
      const scene = await createScene()

      const { team, task, bob, carol } = scene

      await api
        .as(carol)
        .put(API_ROUTES.workspace(team.slug).project().task(task.number).watch)

      const comment = await post(
        team,
        task.number,
        team.owner,
        `Look ${mention(bob)}`,
      )

      await waitForCount(bob, 1)
      await waitForCount(carol, 1)

      const [mentioned] = await ofType(bob, NOTIFICATION_TYPE.COMMENT_MENTION)

      expect(mentioned).toMatchObject({
        actor: { id: team.owner.id },
        workspace: { id: team.id },
        task: { id: task.id, number: task.number },
        data: { count: 1, commentId: comment.id },
      })
      expect(await ofType(bob, NOTIFICATION_TYPE.TASK_COMMENTED)).toEqual([])
      expect(await ofType(carol, NOTIFICATION_TYPE.TASK_COMMENTED)).toHaveLength(1)
      expect(await ofType(carol, NOTIFICATION_TYPE.COMMENT_MENTION)).toEqual([])
      await stayAt(team.owner, 0)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'a person who is mentioned and also watches the task gets one notification, the mention',
    async () => {
      const { team, task, bob } = await createScene()

      await api
        .as(bob)
        .put(API_ROUTES.workspace(team.slug).project().task(task.number).watch)

      await post(team, task.number, team.owner, mention(bob))

      await waitForCount(bob, 1)
      await stayAt(bob, 1)

      expect(await ofType(bob, NOTIFICATION_TYPE.COMMENT_MENTION)).toHaveLength(1)
      expect(await ofType(bob, NOTIFICATION_TYPE.TASK_COMMENTED)).toEqual([])
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'a guest of the project is told, a guest of another project, a person of another workspace and the author are not',
    async () => {
      const { team, task, guest, otherGuest, stranger, bob } = await createScene()

      const body = [guest, otherGuest, stranger, team.owner, bob]
        .map(mention)
        .join(' ')

      const comment = await api
        .as(team.owner)
        .post(
          API_ROUTES.workspace(team.slug).project().task(task.number).comments(),
          { body },
        )

      expect(comment.status).toBe(201)

      await waitForCount(bob, 1)
      await vi.waitFor(
        async () =>
          expect(
            await ofType(guest, NOTIFICATION_TYPE.COMMENT_MENTION),
          ).toHaveLength(1),
        { timeout: WORKER_TIMEOUT_MS },
      )

      expect(await ofType(otherGuest, NOTIFICATION_TYPE.COMMENT_MENTION)).toEqual([])
      await stayAt(stranger, 0)
      await stayAt(team.owner, 0)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'a mention in a code block tells nobody',
    async () => {
      const { team, task, bob, carol } = await createScene()

      await post(team, task.number, team.owner, `\`\`\`\n${mention(bob)}\n\`\`\``)
      await post(team, task.number, team.owner, mention(carol))

      await waitForCount(carol, 1)
      await stayAt(bob, 0)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'an edit tells only the people newly mentioned, and the one mentioned before is not told again',
    async () => {
      const { team, task, bob, carol } = await createScene()

      const comment = await post(team, task.number, team.owner, mention(bob))

      await waitForCount(bob, 1)

      await edit(
        team,
        task.number,
        team.owner,
        comment.id,
        `${mention(bob)} ${mention(carol)}`,
      )

      await waitForCount(carol, 1)
      await stayAt(bob, 1)

      await edit(
        team,
        task.number,
        team.owner,
        comment.id,
        `${mention(bob)} ${mention(carol)} more`,
      )

      await stayAt(carol, 1)
      await stayAt(bob, 1)
    },
    WORKER_TIMEOUT_MS * 3,
  )

  test(
    'a second mention of the same person in the same task collapses while the first is unread',
    async () => {
      const { team, task, bob } = await createScene()

      await post(team, task.number, team.owner, `1 ${mention(bob)}`)

      await waitForCount(bob, 1)

      const second = await post(team, task.number, team.owner, `2 ${mention(bob)}`)

      await vi.waitFor(
        async () => {
          const [collapsed] = await ofType(bob, NOTIFICATION_TYPE.COMMENT_MENTION)

          expect(collapsed?.data).toMatchObject({ count: 2, commentId: second.id })
        },
        { timeout: WORKER_TIMEOUT_MS },
      )

      expect(await countFor(api, bob)).toBe(1)
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test(
    'a person who unwatched the task is told of the mention and is not watching afterwards',
    async () => {
      const { team, task, bob, carol } = await createScene()

      await api
        .as(bob)
        .delete(API_ROUTES.workspace(team.slug).project().task(task.number).watch)

      await post(team, task.number, team.owner, `${mention(bob)} ${mention(carol)}`)

      await waitForCount(bob, 1)
      await waitForCount(carol, 1)

      expect(await watchRowOf(prisma, task.id, bob)).toMatchObject({
        unwatchedAt: expect.any(Date) as Date,
      })

      await post(team, task.number, team.owner, 'A plain comment')

      await waitForCount(carol, 2)
      await stayAt(bob, 1)
    },
    WORKER_TIMEOUT_MS * 3,
  )

  test(
    'a mentioned person watches from then on and hears the next comments',
    async () => {
      const { team, task, bob, dave } = await createScene()

      await post(team, task.number, team.owner, mention(bob))

      await waitForCount(bob, 1)

      await post(team, task.number, dave, 'Later')

      await vi.waitFor(
        async () =>
          expect(await ofType(bob, NOTIFICATION_TYPE.TASK_COMMENTED)).toHaveLength(
            1,
          ),
        { timeout: WORKER_TIMEOUT_MS },
      )
    },
    WORKER_TIMEOUT_MS * 2,
  )
})
