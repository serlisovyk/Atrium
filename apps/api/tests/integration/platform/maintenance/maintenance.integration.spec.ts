import { randomUUID } from 'node:crypto'
import { getQueueToken } from '@nestjs/bullmq'
import type { INestApplication } from '@nestjs/common'
import type { Queue } from 'bullmq'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  STATUS_CATEGORY,
  STATUS_COLOR,
  TRASH_RETENTION_DAYS,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { MaintenanceScheduleService } from '@modules/platform/maintenance/maintenance-schedule.service'
import {
  MAINTENANCE_JOB,
  MAINTENANCE_QUEUE,
  DEADLINE_REMINDERS_PATTERN,
  NIGHTLY_PATTERN,
} from '@modules/platform/maintenance/maintenance.constants'
import type { PrismaService } from '@common/prisma'
import { MS_PER_DAY, MS_PER_HOUR } from '@shared/constants'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createRedisService } from '@tests/support/app/create-redis-service'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'

const EMAIL_DOMAIN = '@maintenance-integration.test'

const REMINDER_HOUR_UTC = 6

const SCHEDULER_COUNT = Object.keys(MAINTENANCE_JOB).length

const NIGHT_HOUR_UTC = 3

const WORKER_TIMEOUT_MS = 15_000

const prefix = `atrium-test-${randomUUID()}`

const apps: INestApplication[] = []

let prisma: PrismaService

let api: ApiClient

let queue: Queue

let schedule: MaintenanceScheduleService

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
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
  api = started.api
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

  test('runs every night at 03:00 UTC, the deadline reminders at 06:00 UTC', async () => {
    await schedule.register()

    const schedulers = await queue.getJobSchedulers()

    for (const { name, pattern, tz, next } of schedulers) {
      const isReminder = name === MAINTENANCE_JOB.DEADLINE_REMINDERS

      expect(pattern).toBe(isReminder ? DEADLINE_REMINDERS_PATTERN : NIGHTLY_PATTERN)
      expect(tz).toBe('UTC')
      expect(new Date(next ?? 0).getUTCHours()).toBe(
        isReminder ? REMINDER_HOUR_UTC : NIGHT_HOUR_UTC,
      )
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

  test(
    'runs the trash-purge job in the worker: only the tasks trashed longer than the retention go, with their subtasks',
    async () => {
      const team = await createTeam('Purge')
      const userId = team.owner.id
      const now = Date.now()

      const project = await prisma.db.project.create({
        data: {
          workspaceId: team.id,
          name: 'Website',
          key: PROJECT_KEY,
          taskCounter: 4,
        },
      })

      const status = await prisma.db.status.create({
        data: {
          projectId: project.id,
          name: 'Todo',
          color: STATUS_COLOR.GRAY,
          category: STATUS_CATEGORY.UNSTARTED,
          rank: 'a',
        },
      })

      const task = (
        number: number,
        deletedDaysAgo: number | null,
        parentId?: string,
      ) =>
        prisma.db.task.create({
          data: {
            projectId: project.id,
            number,
            title: `Task ${number}`,
            statusId: status.id,
            creatorId: userId,
            rank: `r${number}`,
            parentId,
            deletedAt:
              deletedDaysAgo === null
                ? null
                : new Date(now - deletedDaysAgo * MS_PER_DAY),
          },
        })

      const expired = await task(1, TRASH_RETENTION_DAYS + 1)
      const subtask = await task(2, TRASH_RETENTION_DAYS + 1, expired.id)
      const recent = await task(3, 1)
      const liveTask = await task(4, null)

      await queue.add(MAINTENANCE_JOB.TRASH_PURGE, {})

      await vi.waitFor(
        async () => {
          const gone = await prisma.db.task.findUnique({ where: { id: expired.id } })

          expect(gone).toBeNull()
        },
        { timeout: WORKER_TIMEOUT_MS },
      )

      const rows = await prisma.db.task.findMany({
        where: { projectId: project.id },
      })

      expect(rows.map(({ id }) => id).toSorted()).toEqual(
        [recent.id, liveTask.id].toSorted(),
      )
      expect(rows.map(({ id }) => id)).not.toContain(subtask.id)
    },
    WORKER_TIMEOUT_MS * 2,
  )
})
