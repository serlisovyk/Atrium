import type { INestApplication } from '@nestjs/common'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {
  adminJobRunResponseSchema,
  adminJobsResponseSchema,
  AUDIT_EVENT_TYPE,
  BACKUP_JOB,
  BACKUP_QUEUE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { getFakeQueue, type FakeQueue } from '@tests/support/app/queues'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addUser } from '@tests/support/seed/users'

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

const NEXT = Date.parse('2026-12-17T03:00:00.000Z')

const FINISHED = Date.parse('2026-12-16T03:00:02.000Z')

let app: INestApplication
let queue: FakeQueue
let api: ApiClient

beforeEach(async () => {
  resetFakePrisma()
  addUser('Admin', { id: ADMIN_ID })
  addUser('Ada', { id: ADA_ID })
  ;({ app, api } = await createTestApp({
    adminEmails: [ADMIN_EMAIL],
  }))
  queue = getFakeQueue(app)
  queue.getJobSchedulers.mockResolvedValue([
    { name: 'trash-purge', pattern: '0 3 * * *', next: NEXT },
    { name: 'cleanup-expired', pattern: '0 3 * * *', next: NEXT },
  ])
  queue.getJobScheduler.mockImplementation((name: string) =>
    Promise.resolve(name === 'unknown' ? undefined : { name }),
  )
})

afterEach(() => app.close())

describe('GET /api/v1/admin/jobs', () => {
  test('lists the jobs with their next run and their last run', async () => {
    queue.getCompleted.mockResolvedValue([
      {
        name: 'cleanup-expired',
        processedOn: FINISHED - 900,
        finishedOn: FINISHED,
        returnvalue: { summary: 'Deleted', counts: { invites: 1 } },
      },
    ])

    const response = await api.as(ADMIN_ID).get(API_ROUTES.admin.jobs)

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

  test('lists the job of the backup app under its queue', async () => {
    getFakeQueue(app, BACKUP_QUEUE).getJobSchedulers.mockResolvedValue([
      { name: BACKUP_JOB.DB_BACKUP, pattern: '0 2 * * *', next: NEXT },
    ])

    const response = await api.as(ADMIN_ID).get(API_ROUTES.admin.jobs)

    const { jobs } = adminJobsResponseSchema.parse(response.body)

    expect(jobs).toContainEqual(
      expect.objectContaining({ queue: BACKUP_QUEUE, name: BACKUP_JOB.DB_BACKUP }),
    )
  })

  test('shows the last error of a job', async () => {
    queue.getFailed.mockResolvedValue([
      { name: 'trash-purge', finishedOn: FINISHED, failedReason: 'connection lost' },
    ])

    const response = await api.as(ADMIN_ID).get(API_ROUTES.admin.jobs)

    expect(adminJobsResponseSchema.parse(response.body).jobs[1]?.lastError).toEqual({
      failedAt: '2026-12-16T03:00:02.000Z',
      message: 'connection lost',
    })
  })

  test('answers another account 404 NOT_FOUND', async () => {
    const response = await api.as(ADA_ID).get(API_ROUTES.admin.jobs)

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
    expect(queue.getJobSchedulers).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.get(API_ROUTES.admin.jobs)

    expect(response.status).toBe(401)
  })

  test('answers every account 404 when no admin is configured', async () => {
    await app.close()
    ;({ app, api } = await createTestApp({ adminEmails: [] }))
    queue = getFakeQueue(app)

    const response = await api.as(ADMIN_ID).get(API_ROUTES.admin.jobs)

    expect(response.status).toBe(404)
  })
})

describe('POST /api/v1/admin/jobs/:name/run', () => {
  test('queues the job and writes the audit event', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.runJob('cleanup-expired'), {})

    expect(response.status).toBe(202)
    expect(adminJobRunResponseSchema.parse(response.body)).toEqual({
      queue: 'maintenance',
      name: 'cleanup-expired',
    })
    expect(queue.add).toHaveBeenCalledWith(
      'cleanup-expired',
      {},
      {
        jobId: expect.any(String),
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
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.runJob('unknown'), {})

    expect(response.status).toBe(404)
    expect(queue.add).not.toHaveBeenCalled()
    expect(db.auditEvents).toEqual([])
  })

  test('adds the dump of the database to the queue of the backup app', async () => {
    const backups = getFakeQueue(app, BACKUP_QUEUE)
    backups.getJobScheduler.mockResolvedValue({ name: BACKUP_JOB.DB_BACKUP })
    queue.getJobScheduler.mockResolvedValue(undefined)

    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.runJob(BACKUP_JOB.DB_BACKUP), {})

    expect(response.status).toBe(202)
    expect(adminJobRunResponseSchema.parse(response.body)).toEqual({
      queue: BACKUP_QUEUE,
      name: BACKUP_JOB.DB_BACKUP,
    })
    expect(backups.add).toHaveBeenCalledOnce()
    expect(queue.add).not.toHaveBeenCalled()
  })

  test('answers 409 CONFLICT while a manual run of the same job is waiting or running', async () => {
    queue.add.mockResolvedValue({ id: 'earlier-run' })

    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.runJob('cleanup-expired'), {})

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('CONFLICT')
    expect(db.auditEvents).toEqual([])
  })

  test('answers another account 404 and queues nothing', async () => {
    const response = await api
      .as(ADA_ID)
      .post(API_ROUTES.admin.runJob('cleanup-expired'), {})

    expect(response.status).toBe(404)
    expect(queue.add).not.toHaveBeenCalled()
    expect(db.auditEvents).toEqual([])
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.post(
      API_ROUTES.admin.runJob('cleanup-expired'),
      {},
    )

    expect(response.status).toBe(401)
  })

  test('answers 400 for a name that is too long', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.runJob('a'.repeat(101)), {})

    expect(response.status).toBe(400)
  })
})
