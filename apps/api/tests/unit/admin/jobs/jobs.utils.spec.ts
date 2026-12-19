import { describe, expect, test } from 'vitest'
import { toAdminJob } from '@modules/admin/jobs/jobs.utils'

const QUEUE = 'maintenance'

const SCHEDULER = {
  name: 'cleanup-expired',
  pattern: '0 3 * * *',
  next: Date.parse('2026-12-17T03:00:00.000Z'),
}

const RESULT = { summary: 'Deleted', counts: { invites: 2 } }

function completed(name: string, finishedOn: number, returnvalue: unknown = RESULT) {
  return { name, processedOn: finishedOn - 1500, finishedOn, returnvalue }
}

function failed(name: string, finishedOn: number, failedReason = 'boom') {
  return { name, finishedOn, failedReason }
}

const LATE = Date.parse('2026-12-16T03:00:02.000Z')

const EARLY = Date.parse('2026-12-15T03:00:02.000Z')

describe('toAdminJob', () => {
  test('names the queue, the job, the pattern and the next run', () => {
    const job = toAdminJob(QUEUE, SCHEDULER, [], [])

    expect(job).toEqual({
      queue: QUEUE,
      name: 'cleanup-expired',
      pattern: '0 3 * * *',
      nextRunAt: '2026-12-17T03:00:00.000Z',
      lastRun: null,
      lastError: null,
    })
  })

  test('takes null for a scheduler without a pattern and without a next run', () => {
    const job = toAdminJob(QUEUE, { name: 'every' }, [], [])

    expect(job.pattern).toBeNull()
    expect(job.nextRunAt).toBeNull()
  })

  test('takes the newest completed run of the job, with its duration and result', () => {
    const job = toAdminJob(
      QUEUE,
      SCHEDULER,
      [
        completed('cleanup-expired', EARLY),
        completed('cleanup-expired', LATE),
        completed('trash-purge', LATE + 1000),
      ],
      [],
    )

    expect(job.lastRun).toEqual({
      finishedAt: '2026-12-16T03:00:02.000Z',
      durationMs: 1500,
      result: RESULT,
    })
  })

  test('takes a null result for a return value that is not a summary with counts', () => {
    const job = toAdminJob(
      QUEUE,
      SCHEDULER,
      [completed('cleanup-expired', LATE, 7)],
      [],
    )

    expect(job.lastRun?.result).toBeNull()
  })

  test('takes the newest failed run of the job with its reason', () => {
    const job = toAdminJob(
      QUEUE,
      SCHEDULER,
      [],
      [
        failed('cleanup-expired', EARLY, 'old'),
        failed('cleanup-expired', LATE, 'connection lost'),
        failed('trash-purge', LATE + 1000),
      ],
    )

    expect(job.lastError).toEqual({
      failedAt: '2026-12-16T03:00:02.000Z',
      message: 'connection lost',
    })
  })

  test('has no last run and no last error when only other jobs ran', () => {
    const job = toAdminJob(
      QUEUE,
      SCHEDULER,
      [completed('trash-purge', LATE)],
      [failed('trash-purge', LATE)],
    )

    expect(job.lastRun).toBeNull()
    expect(job.lastError).toBeNull()
  })
})
