import { describe, expect, test } from 'vitest'
import {
  adminJobParamsSchema,
  adminJobRunResponseSchema,
  adminJobSchema,
  adminJobsResponseSchema,
  jobResultSchema,
} from './admin-job.schemas'

const RESULT = { summary: 'Deleted expired records', counts: { invites: 2 } }

const JOB = {
  queue: 'maintenance',
  name: 'cleanup-expired',
  pattern: '0 3 * * *',
  nextRunAt: '2026-12-17T03:00:00.000Z',
  lastRun: {
    finishedAt: '2026-12-16T03:00:02.000Z',
    durationMs: 1800,
    result: RESULT,
  },
  lastError: { failedAt: '2026-12-15T03:00:05.000Z', message: 'connection lost' },
}

const NEVER_RAN = { ...JOB, lastRun: null, lastError: null }

describe('jobResultSchema', () => {
  test('accepts a summary with counts', () => {
    expect(jobResultSchema.parse(RESULT)).toEqual(RESULT)
  })

  test.each([
    ['a number', 3],
    ['a summary without counts', { summary: 'Done' }],
    ['a count that is not a number', { summary: 'Done', counts: { a: 'x' } }],
  ])('rejects %s', (_label, value) => {
    expect(jobResultSchema.safeParse(value).success).toBe(false)
  })
})

describe('adminJobSchema', () => {
  test('accepts a job with its last run and its last error', () => {
    expect(adminJobSchema.parse(JOB)).toEqual(JOB)
  })

  test('accepts a job that never ran', () => {
    expect(adminJobSchema.parse(NEVER_RAN)).toEqual(NEVER_RAN)
  })

  test('accepts a run whose result is null', () => {
    const job = { ...JOB, lastRun: { ...JOB.lastRun, result: null } }

    expect(adminJobSchema.safeParse(job).success).toBe(true)
  })

  test('accepts a scheduler without a pattern and without a next run', () => {
    const job = { ...NEVER_RAN, pattern: null, nextRunAt: null }

    expect(adminJobSchema.safeParse(job).success).toBe(true)
  })

  test.each(['queue', 'name', 'pattern', 'nextRunAt', 'lastRun', 'lastError'])(
    'rejects a job without the %s',
    (field) => {
      expect(adminJobSchema.safeParse({ ...JOB, [field]: undefined }).success).toBe(
        false,
      )
    },
  )
})

describe('adminJobsResponseSchema', () => {
  test('accepts a list and an empty list', () => {
    expect(adminJobsResponseSchema.parse({ jobs: [JOB] })).toEqual({ jobs: [JOB] })
    expect(adminJobsResponseSchema.parse({ jobs: [] })).toEqual({ jobs: [] })
  })
})

describe('adminJobParamsSchema', () => {
  test('accepts a name', () => {
    expect(adminJobParamsSchema.parse({ name: 'trash-purge' })).toEqual({
      name: 'trash-purge',
    })
  })

  test('rejects an empty name', () => {
    expect(adminJobParamsSchema.safeParse({ name: '' }).success).toBe(false)
  })
})

describe('adminJobRunResponseSchema', () => {
  test('holds the queue and the name', () => {
    const response = { queue: 'maintenance', name: 'trash-purge' }

    expect(adminJobRunResponseSchema.parse(response)).toEqual(response)
  })
})
