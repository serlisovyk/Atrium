import { ConflictException, NotFoundException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { AUDIT_EVENT_TYPE } from '@atrium/shared'
import { JOB_QUEUES_TOKEN } from '@modules/admin/jobs/jobs.constants'
import { JobsService } from '@modules/admin/jobs/jobs.service'
import { AuditService } from '@modules/platform/audit'
import { createFakeQueue } from '@tests/support/app/queues'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const NEXT = Date.parse('2026-12-17T03:00:00.000Z')

const FINISHED = Date.parse('2026-12-16T03:00:02.000Z')

const audit = { record: vi.fn() }

let queue: ReturnType<typeof createFakeQueue>

let service: JobsService

beforeEach(async () => {
  queue = createFakeQueue()
  audit.record.mockReset()

  const moduleRef = await Test.createTestingModule({
    providers: [
      JobsService,
      { provide: JOB_QUEUES_TOKEN, useValue: [queue] },
      { provide: AuditService, useValue: audit },
    ],
  }).compile()

  service = moduleRef.get(JobsService)
})

describe('JobsService.list', () => {
  test('lists the schedulers of the queue by name, each with its last run', async () => {
    queue.getJobSchedulers.mockResolvedValue([
      { name: 'trash-purge', pattern: '0 3 * * *', next: NEXT },
      { name: 'cleanup-expired', pattern: '0 3 * * *', next: NEXT },
    ])
    queue.getCompleted.mockResolvedValue([
      {
        name: 'cleanup-expired',
        processedOn: FINISHED - 900,
        finishedOn: FINISHED,
        returnvalue: { summary: 'Deleted', counts: { invites: 1 } },
      },
    ])

    const { jobs } = await service.list()

    expect(jobs.map(({ name }) => name)).toEqual(['cleanup-expired', 'trash-purge'])
    expect(jobs[0]?.lastRun?.durationMs).toBe(900)
    expect(jobs[1]?.lastRun).toBeNull()
  })

  test('lists nothing when no scheduler is registered', async () => {
    expect(await service.list()).toEqual({ jobs: [] })
  })
})

describe('JobsService.run', () => {
  beforeEach(() => {
    queue.getJobScheduler.mockResolvedValue({ name: 'trash-purge' })
  })

  test('adds the job to its queue and writes the audit event', async () => {
    const response = await service.run(ADMIN_ID, 'trash-purge')

    expect(response).toEqual({ queue: 'maintenance', name: 'trash-purge' })
    expect(queue.add).toHaveBeenCalledWith(
      'trash-purge',
      {},
      {
        jobId: expect.any(String) as string,
        deduplication: { id: 'trash-purge' },
      },
    )
    expect(audit.record).toHaveBeenCalledWith({
      type: AUDIT_EVENT_TYPE.JOB_RUN_REQUESTED,
      actorId: ADMIN_ID,
      details: { queue: 'maintenance', name: 'trash-purge' },
    })
  })

  test('is 404 for a name no scheduler has and touches nothing', async () => {
    queue.getJobScheduler.mockResolvedValue(undefined)

    await expect(service.run(ADMIN_ID, 'unknown')).rejects.toBeInstanceOf(
      NotFoundException,
    )
    expect(queue.add).not.toHaveBeenCalled()
    expect(audit.record).not.toHaveBeenCalled()
  })

  test('is 409 when the queue deduplicates the job into an earlier run, and writes no audit event', async () => {
    queue.add.mockResolvedValue({ id: 'earlier-run' })

    await expect(service.run(ADMIN_ID, 'trash-purge')).rejects.toBeInstanceOf(
      ConflictException,
    )
    expect(audit.record).not.toHaveBeenCalled()
  })

  test('queues exactly one of several parallel runs of a job and refuses the rest', async () => {
    const holders = new Set<string>()

    queue.add.mockImplementation((name, _data, options) => {
      const id = holders.has(name) ? 'earlier-run' : options.jobId

      holders.add(name)

      return Promise.resolve({ id })
    })

    const results = await Promise.allSettled(
      Array.from({ length: 6 }, () => service.run(ADMIN_ID, 'trash-purge')),
    )

    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
    expect(
      results.filter(
        (result) =>
          result.status === 'rejected' && result.reason instanceof ConflictException,
      ),
    ).toHaveLength(5)
    expect(audit.record).toHaveBeenCalledTimes(1)
  })
})
