import { describe, expect, test } from 'vitest'
import {
  sprintTimeReportQuerySchema,
  timeReportQuerySchema,
  timeReportResponseSchema,
} from './time-report.schemas'

const ID = 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12'

const REPORT = {
  period: { from: '2026-12-01', to: '2026-12-14', timeZone: null },
  sprint: null,
  spentMinutes: 90,
  estimateMinutes: 60,
  tasks: [
    {
      key: 'WEB-1',
      number: 1,
      title: 'Login',
      estimateMinutes: 60,
      spentMinutes: 90,
      differenceMinutes: 30,
    },
  ],
  people: [
    { userId: ID, name: 'Ada', avatarUrl: null, spentMinutes: 90, taskCount: 2 },
  ],
}

describe('sprintTimeReportQuerySchema', () => {
  test('defaults to UTC', () => {
    expect(sprintTimeReportQuerySchema.parse({})).toEqual({ tz: 'UTC' })
  })

  test('keeps a known zone and rejects an unknown one', () => {
    expect(sprintTimeReportQuerySchema.parse({ tz: 'Europe/Kyiv' })).toEqual({
      tz: 'Europe/Kyiv',
    })

    expect(sprintTimeReportQuerySchema.safeParse({ tz: 'Mars/Base' }).success).toBe(
      false,
    )
  })
})

describe('timeReportQuerySchema', () => {
  test('reads the days and drops a time zone', () => {
    expect(
      timeReportQuerySchema.parse({
        from: '2026-12-01',
        to: '2026-12-31',
        tz: 'Europe/Kyiv',
      }),
    ).toEqual({ from: '2026-12-01', to: '2026-12-31' })
  })

  test('accepts one day and a period of 366 days', () => {
    expect(
      timeReportQuerySchema.safeParse({ from: '2026-12-01', to: '2026-12-01' })
        .success,
    ).toBe(true)

    expect(
      timeReportQuerySchema.safeParse({ from: '2026-01-01', to: '2027-01-01' })
        .success,
    ).toBe(true)
  })

  test('rejects a period of 367 days', () => {
    expect(
      timeReportQuerySchema.safeParse({ from: '2026-01-01', to: '2027-01-02' })
        .success,
    ).toBe(false)
  })

  test('rejects an end before the start', () => {
    const result = timeReportQuerySchema.safeParse({
      from: '2026-12-02',
      to: '2026-12-01',
    })

    expect(result.success).toBe(false)
  })

  test.each([
    {},
    { from: '2026-12-01' },
    { to: '2026-12-01' },
    { from: '2026-12-1', to: '2026-12-02' },
    { from: '2026-12-01', to: 'tomorrow' },
  ])('rejects %j', (query) => {
    expect(timeReportQuerySchema.safeParse(query).success).toBe(false)
  })
})

describe('timeReportResponseSchema', () => {
  test('accepts a report of a period', () => {
    const body = { report: REPORT }

    expect(timeReportResponseSchema.parse(body)).toEqual(body)
  })

  test('accepts the sprint, a task without an estimate and an unknown author', () => {
    const report = {
      ...REPORT,
      period: { from: '2026-12-01', to: '2026-12-14', timeZone: 'UTC' },
      sprint: { id: ID, number: 1, name: 'Sprint 1' },
      tasks: [
        {
          key: 'WEB-2',
          number: 2,
          title: 'Logout',
          estimateMinutes: null,
          spentMinutes: 0,
          differenceMinutes: null,
        },
      ],
      people: [
        { userId: ID, name: null, avatarUrl: null, spentMinutes: 0, taskCount: 0 },
      ],
    }

    expect(timeReportResponseSchema.parse({ report })).toEqual({ report })
  })

  test('rejects a report without people', () => {
    const report = { ...REPORT, people: undefined }

    expect(timeReportResponseSchema.safeParse({ report }).success).toBe(false)
  })
})
