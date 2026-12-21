import { randomUUID } from 'node:crypto'
import { getQueueToken } from '@nestjs/bullmq'
import type { INestApplication } from '@nestjs/common'
import type { Queue } from 'bullmq'
import { expect, vi } from 'vitest'
import { WORKSPACE_ROLE, type NotificationType } from '@atrium/shared'
import { NOTIFY_QUEUE } from '@modules/activity/notifications/notifications.constants'
import type { PrismaService } from '@common/prisma'
import { createRedisService } from '@tests/support/app/create-redis-service'
import { PROJECT_KEY } from '@tests/support/constants'
import { countFor, listAs } from '@tests/support/domain/notifications'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

export const WORKER_TIMEOUT_MS = 15_000

export const OTHER_KEY = 'OPS'

export const queuePrefix = `atrium-test-${randomUUID()}`

export interface Scene {
  team: Team
  admin: Session
  bob: Session
  carol: Session
  guest: Session
  projectId: string
}

export async function deleteQueueKeys(): Promise<void> {
  const redis = createRedisService(process.env.REDIS_URL ?? '')

  try {
    const keys = await redis.keys(`${queuePrefix}:*`)

    if (keys.length > 0) await redis.del(...keys)
  } finally {
    redis.onModuleDestroy()
  }
}

export async function waitForNotifyQueueIdle(app: INestApplication) {
  const queue = app.get<Queue>(getQueueToken(NOTIFY_QUEUE))

  await vi.waitFor(
    async () => {
      const pending = await queue.getJobCountByTypes('waiting', 'active', 'delayed')

      expect(pending).toBe(0)
    },
    { timeout: WORKER_TIMEOUT_MS },
  )
}

export function createNotificationEventsHarness(
  getApp: () => INestApplication,
  getApi: () => ApiClient,
  getPrisma: () => PrismaService,
  emailDomain: string,
) {
  const helpers = createIntegrationHelpers(getApi, getPrisma, emailDomain)

  async function createScene(): Promise<Scene> {
    const team = await helpers.createTeam('Team')

    const project = await createProject(getApi(), team, PROJECT_KEY)

    await createProject(getApi(), team, OTHER_KEY)

    return {
      team,
      projectId: project.id,
      admin: await helpers.addMember(team, ADMIN),
      bob: await helpers.addMember(team, MEMBER),
      carol: await helpers.addMember(team, MEMBER),
      guest: await helpers.addMember(team, GUEST),
    }
  }

  function comment(
    scene: Scene,
    actor: Session,
    number: number,
    body = 'Looks good',
  ) {
    return getApi()
      .as(actor)
      .post(
        API_ROUTES.workspace(scene.team.slug).project().task(number).comments(),
        {
          body,
        },
      )
  }

  async function ofType(session: Session, type: NotificationType) {
    const { items } = await listAs(getApi(), session)

    return items.filter((item) => item.type === type)
  }

  async function waitForCount(session: Session, count: number) {
    await vi.waitFor(
      async () => expect(await countFor(getApi(), session)).toBe(count),
      { timeout: WORKER_TIMEOUT_MS },
    )
  }

  async function stayAt(session: Session, count: number) {
    await waitForNotifyQueueIdle(getApp())

    expect(await countFor(getApi(), session)).toBe(count)
  }

  return { ...helpers, createScene, comment, ofType, waitForCount, stayAt }
}
