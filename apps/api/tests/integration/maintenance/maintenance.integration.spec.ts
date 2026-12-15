import { randomUUID } from 'node:crypto'
import { getQueueToken } from '@nestjs/bullmq'
import type { INestApplication } from '@nestjs/common'
import type { Queue } from 'bullmq'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { MaintenanceScheduleService } from '@modules/maintenance/maintenance-schedule.service'
import {
  MAINTENANCE_JOB,
  MAINTENANCE_QUEUE,
  NIGHTLY_PATTERN,
} from '@modules/maintenance/maintenance.constants'
import type { PrismaService } from '@common/prisma'
import { MS_PER_DAY, MS_PER_HOUR } from '@shared/constants'
import {
  createIntegrationApp,
  createIntegrationHelpers,
} from '../../support/integration'
import { createRedisService } from '../../support/redis'

const EMAIL_DOMAIN = '@maintenance-integration.test'

const SCHEDULER_COUNT = Object.keys(MAINTENANCE_JOB).length

const NIGHT_HOUR_UTC = 3

const WORKER_TIMEOUT_MS = 15_000

const prefix = `atrium-test-${randomUUID()}`

const apps: INestApplication[] = []

let prisma: PrismaService

let server: App

let queue: Queue

let schedule: MaintenanceScheduleService

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

async function startApp() {
  const started = await createIntegrationApp(
    { 'queue.prefix': prefix },
    { hasQueues: true },
  )

  apps.push(started.app)

  return started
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
  const started = await startApp()

  prisma = started.prisma
  server = started.server
  queue = started.app.get<Queue>(getQueueToken(MAINTENANCE_QUEUE))
  schedule = started.app.get(MaintenanceScheduleService)
})

afterAll(async () => {
  await deleteTestData()
  await Promise.all(apps.map((app) => app.close()))
  await deleteQueueKeys()
})

describe('the maintenance queue', () => {
  test('keeps one scheduler per job when the schedule is registered twice', async () => {
    await schedule.register()
    await schedule.register()

    const schedulers = await queue.getJobSchedulers()

    expect(schedulers.map(({ name }) => name).toSorted()).toEqual(
      Object.values(MAINTENANCE_JOB).toSorted(),
    )
    expect(schedulers).toHaveLength(SCHEDULER_COUNT)
  })

  test('runs every night at 03:00 UTC', async () => {
    await schedule.register()

    const schedulers = await queue.getJobSchedulers()

    for (const { pattern, tz, next } of schedulers) {
      expect(pattern).toBe(NIGHTLY_PATTERN)
      expect(tz).toBe('UTC')
      expect(new Date(next ?? 0).getUTCHours()).toBe(NIGHT_HOUR_UTC)
    }
  })

  test('keeps one scheduler per job when a second instance of the API starts', async () => {
    const second = await startApp()

    await second.app.get(MaintenanceScheduleService).register()

    const schedulers = await queue.getJobSchedulers()

    expect(schedulers).toHaveLength(SCHEDULER_COUNT)
  })

  test('gives the next jobs 3 attempts with an exponential backoff', async () => {
    const [scheduler] = await queue.getJobSchedulers()

    const jobs = await queue.getDelayed()

    const job = jobs.find(({ name }) => name === scheduler?.name)

    expect(job?.opts).toMatchObject({
      attempts: 3,
      backoff: { type: 'exponential' },
    })
  })

  test(
    'runs the cleanup-expired job in the worker: only the expired rows go',
    async () => {
      const team = await createTeam('Cleanup')
      const userId = team.owner.id
      const now = Date.now()

      const [expiredToken, liveToken] = await Promise.all(
        [-MS_PER_HOUR, MS_PER_HOUR].map((offset) =>
          prisma.db.refreshToken.create({
            data: {
              userId,
              sessionId: randomUUID(),
              tokenHash: randomUUID(),
              expiresAt: new Date(now + offset),
            },
          }),
        ),
      )

      const [, recentInvite, liveInvite] = await Promise.all(
        [-40 * MS_PER_DAY, -MS_PER_DAY, MS_PER_DAY].map((offset) =>
          prisma.db.invite.create({
            data: {
              workspaceId: team.id,
              createdById: userId,
              tokenHash: randomUUID(),
              role: WORKSPACE_ROLE.MEMBER,
              expiresAt: new Date(now + offset),
            },
          }),
        ),
      )

      const [, , liveLink] = await Promise.all(
        [
          { expiresAt: new Date(now - MS_PER_HOUR), usedAt: null },
          { expiresAt: new Date(now + MS_PER_HOUR), usedAt: new Date(now) },
          { expiresAt: new Date(now + MS_PER_HOUR), usedAt: null },
        ].map((times) =>
          prisma.db.passwordResetLink.create({
            data: { userId, tokenHash: randomUUID(), ...times },
          }),
        ),
      )

      await queue.add(MAINTENANCE_JOB.CLEANUP_EXPIRED, {})

      await vi.waitFor(
        async () => {
          const expired = await prisma.db.refreshToken.findUnique({
            where: { id: expiredToken?.id },
          })

          expect(expired).toBeNull()
        },
        { timeout: WORKER_TIMEOUT_MS },
      )

      const tokens = await prisma.db.refreshToken.findMany({ where: { userId } })

      const invites = await prisma.db.invite.findMany({
        where: { workspaceId: team.id },
      })

      const links = await prisma.db.passwordResetLink.findMany({ where: { userId } })

      expect(tokens.map(({ id }) => id)).toContain(liveToken?.id)
      expect(tokens).toHaveLength(2)
      expect(invites.map(({ id }) => id).toSorted()).toEqual(
        [recentInvite?.id, liveInvite?.id].toSorted(),
      )
      expect(links.map(({ id }) => id)).toEqual([liveLink?.id])
    },
    WORKER_TIMEOUT_MS * 2,
  )
})
