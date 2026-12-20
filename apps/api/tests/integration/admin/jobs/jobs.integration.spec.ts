import { randomUUID } from 'node:crypto'
import { getQueueToken } from '@nestjs/bullmq'
import type { INestApplication } from '@nestjs/common'
import type { Queue } from 'bullmq'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  adminJobsResponseSchema,
  authResponseSchema,
  AUDIT_EVENT_TYPE,
} from '@atrium/shared'
import { MaintenanceScheduleService } from '@modules/platform/maintenance/maintenance-schedule.service'
import {
  MAINTENANCE_JOB,
  MAINTENANCE_QUEUE,
} from '@modules/platform/maintenance/maintenance.constants'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createRedisService } from '@tests/support/app/create-redis-service'
import { PASSWORD } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import { REGISTER_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@jobs-integration.test'

const ADMIN_EMAIL = `admin${EMAIL_DOMAIN}`

vi.hoisted(() => vi.stubEnv('ADMIN_EMAILS', 'admin@jobs-integration.test'))

const JOBS_PATH = '/api/v1/admin/jobs'

const WORKER_TIMEOUT_MS = 15_000

const prefix = `atrium-test-${randomUUID()}`

let app: INestApplication

let prisma: PrismaService

let server: App

const { deleteTestData, createTeam } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

let adminToken: string

let adminId: string

async function registerAdmin(): Promise<void> {
  const response = await request(server)
    .post(REGISTER_PATH)
    .send({ email: ADMIN_EMAIL, name: 'Server Admin', password: PASSWORD })

  const { accessToken, user } = authResponseSchema.parse(response.body)

  adminToken = accessToken
  adminId = user.id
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

async function listJobs() {
  const response = await request(server)
    .get(JOBS_PATH)
    .set('Authorization', `Bearer ${adminToken}`)

  return adminJobsResponseSchema.parse(response.body).jobs
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp(
    { 'queue.prefix': prefix },
    { hasQueues: true },
  ))
  await app.get(MaintenanceScheduleService).register()
  await deleteTestData()
  await resetRedisRateLimits()
  await registerAdmin()
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
  await deleteQueueKeys()
})

describe('the admin jobs', () => {
  test('lists every scheduled job with its next run and no run yet', async () => {
    const jobs = await listJobs()

    expect(jobs.map(({ name }) => name)).toEqual(
      Object.values(MAINTENANCE_JOB).toSorted(),
    )
    expect(jobs.every(({ nextRunAt }) => nextRunAt !== null)).toBe(true)
    expect(jobs.every(({ lastRun }) => lastRun === null)).toBe(true)
  })

  test(
    'runs a job on demand: the worker finishes it, the list shows its result and the audit log the request',
    async () => {
      const response = await request(server)
        .post(`${JOBS_PATH}/${MAINTENANCE_JOB.TRASH_PURGE}/run`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({})

      expect(response.status).toBe(202)

      await vi.waitFor(
        async () => {
          const jobs = await listJobs()

          const job = jobs.find(({ name }) => name === MAINTENANCE_JOB.TRASH_PURGE)

          expect(job?.lastRun).not.toBeNull()
        },
        { timeout: WORKER_TIMEOUT_MS },
      )

      const jobs = await listJobs()

      const purge = jobs.find(({ name }) => name === MAINTENANCE_JOB.TRASH_PURGE)

      const cleanup = jobs.find(
        ({ name }) => name === MAINTENANCE_JOB.CLEANUP_EXPIRED,
      )

      expect(purge?.lastRun?.result).toEqual({
        summary: expect.stringContaining('Purged trashed tasks') as string,
        counts: { tasks: expect.any(Number) as number },
      })
      expect(purge?.lastError).toBeNull()
      expect(cleanup?.lastRun).toBeNull()

      const events = await prisma.db.auditEvent.findMany({
        where: { actorId: adminId },
      })

      expect(events).toEqual([
        expect.objectContaining({
          type: AUDIT_EVENT_TYPE.JOB_RUN_REQUESTED,
          details: { queue: 'maintenance', name: MAINTENANCE_JOB.TRASH_PURGE },
        }),
      ])
    },
    WORKER_TIMEOUT_MS * 2,
  )

  test('answers 404 for a job no scheduler has', async () => {
    const response = await request(server)
      .post(`${JOBS_PATH}/unknown/run`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({})

    expect(response.status).toBe(404)
  })

  test('answers an account that is not the admin 404 on both routes', async () => {
    const team = await createTeam('Jobs')

    const list = await request(server)
      .get(JOBS_PATH)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const run = await request(server)
      .post(`${JOBS_PATH}/${MAINTENANCE_JOB.TRASH_PURGE}/run`)
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({})

    expect(list.status).toBe(404)
    expect(run.status).toBe(404)
  })

  test(
    'accepts one of several parallel runs of a job and refuses the rest with 409',
    async () => {
      const queue = app.get<Queue>(getQueueToken(MAINTENANCE_QUEUE))

      await queue.pause()

      try {
        const responses = await Promise.all(
          Array.from({ length: 6 }, () =>
            request(server)
              .post(`${JOBS_PATH}/${MAINTENANCE_JOB.CLEANUP_EXPIRED}/run`)
              .set('Authorization', `Bearer ${adminToken}`)
              .send({}),
          ),
        )

        expect(responses.map(({ status }) => status).toSorted()).toEqual([
          202, 409, 409, 409, 409, 409,
        ])
      } finally {
        await queue.resume()
      }

      await vi.waitFor(
        async () => {
          const jobs = await listJobs()

          const job = jobs.find(
            ({ name }) => name === MAINTENANCE_JOB.CLEANUP_EXPIRED,
          )

          expect(job?.lastRun).not.toBeNull()
        },
        { timeout: WORKER_TIMEOUT_MS },
      )
    },
    WORKER_TIMEOUT_MS * 2,
  )
})
