import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  formatMention,
  NOTIFICATION_TYPE,
  statusesResponseSchema,
  WORKSPACE_ROLE,
  type NotificationType,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createRedisService } from '@tests/support/app/create-redis-service'
import { PROJECT_KEY } from '@tests/support/constants'
import { waitForNotifyQueueIdle } from '@tests/support/domain/notification-events'
import {
  putPreferences,
  turnOff,
} from '@tests/support/domain/notification-preferences'
import { listAs } from '@tests/support/domain/notifications'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject, createTask } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { TASK_STATUS_CHANGED, COMMENT_MENTION } = NOTIFICATION_TYPE

const EMAIL_DOMAIN = '@notification-preferences-queue-integration.test'

const WORKER_TIMEOUT_MS = 15_000

const prefix = `atrium-test-${randomUUID()}`

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function createScene() {
  const team = await createTeam('Team')

  await createProject(api, team, PROJECT_KEY)

  const bob = await addMember(team, WORKSPACE_ROLE.MEMBER)

  const task = await createTask(api, team, team.owner, { assigneeId: bob.id })

  return { team, bob, task }
}

async function typesOf(session: Session) {
  const { items } = await listAs(api, session)

  return items.map(({ type }) => type).toSorted()
}

async function waitForTypes(session: Session, types: NotificationType[]) {
  await vi.waitFor(
    async () => expect(await typesOf(session)).toEqual(types.toSorted()),
    {
      timeout: WORKER_TIMEOUT_MS,
    },
  )
}

async function moveTask(team: Team, number: number, statusId: string | undefined) {
  await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project().task(number).move, { statusId })
}

async function otherStatusId(team: Team, currentId: string) {
  const response = await api
    .as(team.owner)
    .get(API_ROUTES.workspace(team.slug).project().statuses())

  const { statuses } = statusesResponseSchema.parse(response.body)

  return statuses.find(({ id }) => id !== currentId)?.id
}

async function settle() {
  await waitForNotifyQueueIdle(app)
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

describe('the notify job and the notification preferences, through the queue and the worker', () => {
  test(
    'a status change makes nothing for who turned it off, a mention still comes, and turning it on again brings it back',
    async () => {
      const { team, bob, task } = await createScene()

      await waitForTypes(bob, [NOTIFICATION_TYPE.TASK_ASSIGNED])

      await turnOff(api, bob, TASK_STATUS_CHANGED)

      const target = await otherStatusId(team, task.statusId)

      await moveTask(team, task.number, target)

      await api
        .as(team.owner)
        .post(
          API_ROUTES.workspace(team.slug).project().task(task.number).comments(),
          {
            body: `${formatMention(bob.id, 'Bob')} look`,
          },
        )

      await waitForTypes(bob, [NOTIFICATION_TYPE.TASK_ASSIGNED, COMMENT_MENTION])
      await settle()
      expect(await typesOf(bob)).toEqual(
        [NOTIFICATION_TYPE.TASK_ASSIGNED, COMMENT_MENTION].toSorted(),
      )

      await putPreferences(api, bob, { items: [] })
      await moveTask(team, task.number, task.statusId)

      await waitForTypes(bob, [
        NOTIFICATION_TYPE.TASK_ASSIGNED,
        COMMENT_MENTION,
        TASK_STATUS_CHANGED,
      ])
    },
    WORKER_TIMEOUT_MS * 3,
  )

  test(
    'only the person who turned a type off is skipped',
    async () => {
      const { team, bob, task } = await createScene()

      const carol = await addMember(team, WORKSPACE_ROLE.MEMBER)

      await api
        .as(carol)
        .put(API_ROUTES.workspace(team.slug).project().task(task.number).watch)
      await waitForTypes(bob, [NOTIFICATION_TYPE.TASK_ASSIGNED])
      await turnOff(api, bob, TASK_STATUS_CHANGED)

      await moveTask(team, task.number, await otherStatusId(team, task.statusId))

      await waitForTypes(carol, [TASK_STATUS_CHANGED])
      await settle()
      expect(await typesOf(bob)).toEqual([NOTIFICATION_TYPE.TASK_ASSIGNED])
    },
    WORKER_TIMEOUT_MS * 2,
  )
})
