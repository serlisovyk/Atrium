import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {
  adminJobRunResponseSchema,
  adminJobsResponseSchema,
  AUDIT_EVENT_TYPE,
  errorResponseSchema,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { getFakeQueue, type FakeQueue } from '@tests/support/app/queues'
import { SESSION_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { addUser } from '@tests/support/seed/users'

const JOBS_PATH = '/api/v1/admin/jobs'

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

const NEXT = Date.parse('2026-12-17T03:00:00.000Z')

const FINISHED = Date.parse('2026-12-16T03:00:02.000Z')

let app: INestApplication
let jwtService: JwtService
let queue: FakeQueue
let server: App

async function createApp(adminEmails: string[] = [ADMIN_EMAIL]) {
  const testApp = await createTestApp({
    config: { 'auth.adminEmails': adminEmails },
  })

  jwtService = testApp.jwtService
  server = testApp.server
  queue = getFakeQueue(testApp.app)

  return testApp.app
}

async function call(
  method: 'get' | 'post',
  userId: string | null,
  path: string,
  body?: object,
) {
  const pending = request(server)[method](path).send(body)

  if (!userId) return pending

  const token = await jwtService.signAsync({ sub: userId, sid: SESSION_ID })

  return pending.set('Authorization', `Bearer ${token}`)
}

function listAs(userId: string | null) {
  return call('get', userId, JOBS_PATH)
}

function runAs(userId: string | null, name: string) {
  return call('post', userId, `${JOBS_PATH}/${name}/run`, {})
}

beforeEach(async () => {
  resetFakePrisma()
  addUser('Admin', { id: ADMIN_ID })
  addUser('Ada', { id: ADA_ID })
  app = await createApp()
  queue.getJobSchedulers.mockResolvedValue([
    { name: 'trash-purge', pattern: '0 3 * * *', next: NEXT },
    { name: 'cleanup-expired', pattern: '0 3 * * *', next: NEXT },
  ])
  queue.getJobScheduler.mockImplementation((name: string) =>
    Promise.resolve(name === 'unknown' ? undefined : { name }),
  )
})

afterEach(() => app.close())

describe('GET /admin/jobs', () => {
  test('lists the jobs with their next run and their last run', async () => {
    queue.getCompleted.mockResolvedValue([
      {
        name: 'cleanup-expired',
        processedOn: FINISHED - 900,
        finishedOn: FINISHED,
        returnvalue: { summary: 'Deleted', counts: { invites: 1 } },
      },
    ])

    const response = await listAs(ADMIN_ID)

    expect(response.status).toBe(200)

    const { jobs } = adminJobsResponseSchema.parse(response.body)

    expect(jobs.map(({ name }) => name)).toEqual(['cleanup-expired', 'trash-purge'])
    expect(jobs[0]).toMatchObject({
      queue: 'maintenance',
      pattern: '0 3 * * *',
      nextRunAt: '2026-12-17T03:00:00.000Z',
      lastRun: {
        finishedAt: '2026-12-16T03:00:02.000Z',
        durationMs: 900,
        result: { summary: 'Deleted', counts: { invites: 1 } },
      },
      lastError: null,
    })
  })

  test('shows the last error of a job', async () => {
    queue.getFailed.mockResolvedValue([
      { name: 'trash-purge', finishedOn: FINISHED, failedReason: 'connection lost' },
    ])

    const response = await listAs(ADMIN_ID)

    expect(adminJobsResponseSchema.parse(response.body).jobs[1]?.lastError).toEqual({
      failedAt: '2026-12-16T03:00:02.000Z',
      message: 'connection lost',
    })
  })

  test('answers another account 404 NOT_FOUND', async () => {
    const response = await listAs(ADA_ID)

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
    expect(queue.getJobSchedulers).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await listAs(null)

    expect(response.status).toBe(401)
  })

  test('answers every account 404 when no admin is configured', async () => {
    await app.close()
    app = await createApp([])

    const response = await listAs(ADMIN_ID)

    expect(response.status).toBe(404)
  })
})

describe('POST /admin/jobs/:name/run', () => {
  test('queues the job and writes the audit event', async () => {
    const response = await runAs(ADMIN_ID, 'cleanup-expired')

    expect(response.status).toBe(202)
    expect(adminJobRunResponseSchema.parse(response.body)).toEqual({
      queue: 'maintenance',
      name: 'cleanup-expired',
    })
    expect(queue.add).toHaveBeenCalledWith(
      'cleanup-expired',
      {},
      {
        jobId: expect.any(String) as string,
        deduplication: { id: 'cleanup-expired' },
      },
    )
    expect(db.auditEvents).toEqual([
      expect.objectContaining({
        type: AUDIT_EVENT_TYPE.JOB_RUN_REQUESTED,
        actorId: ADMIN_ID,
        workspaceId: null,
        details: { queue: 'maintenance', name: 'cleanup-expired' },
      }),
    ])
  })

  test('answers 404 for an unknown job and queues nothing', async () => {
    const response = await runAs(ADMIN_ID, 'unknown')

    expect(response.status).toBe(404)
    expect(queue.add).not.toHaveBeenCalled()
    expect(db.auditEvents).toEqual([])
  })

  test('answers 409 CONFLICT while a manual run of the same job is waiting or running', async () => {
    queue.add.mockResolvedValue({ id: 'earlier-run' })

    const response = await runAs(ADMIN_ID, 'cleanup-expired')

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('CONFLICT')
    expect(db.auditEvents).toEqual([])
  })

  test('answers another account 404 and queues nothing', async () => {
    const response = await runAs(ADA_ID, 'cleanup-expired')

    expect(response.status).toBe(404)
    expect(queue.add).not.toHaveBeenCalled()
    expect(db.auditEvents).toEqual([])
  })

  test('answers 401 without a token', async () => {
    const response = await runAs(null, 'cleanup-expired')

    expect(response.status).toBe(401)
  })

  test('answers 400 for a name that is too long', async () => {
    const response = await runAs(ADMIN_ID, 'a'.repeat(101))

    expect(response.status).toBe(400)
  })
})
