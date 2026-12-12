import { describe, expect, test } from 'vitest'
import { ANALYTICS_WEEKS_DEFAULT, ANALYTICS_WEEKS_MAX } from '../constants'
import {
  projectAnalyticsQuerySchema,
  projectAnalyticsResponseSchema,
} from './project-analytics.schemas'

const ID = 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12'

const CATEGORIES = ['backlog', 'unstarted', 'started', 'done', 'canceled']

const PRIORITIES = ['none', 'low', 'medium', 'high', 'urgent']

const ANALYTICS = {
  period: { from: '2026-10-19', to: '2026-12-11', weeks: 8, timeZone: 'UTC' },
  tasks: {
    total: 0,
    byCategory: CATEGORIES.map((category) => ({ category, count: 0 })),
    byPriority: PRIORITIES.map((priority) => ({ priority, count: 0 })),
    overdue: 0,
  },
  throughput: [{ weekStart: '2026-12-07', completed: 0 }],
  cycleTime: { tasks: 0, averageMinutes: null, medianMinutes: null },
  spentMinutes: 0,
  sprints: null,
}

describe('projectAnalyticsQuerySchema', () => {
  test('defaults to eight weeks in UTC', () => {
    expect(projectAnalyticsQuerySchema.parse({})).toEqual({
      weeks: ANALYTICS_WEEKS_DEFAULT,
      tz: 'UTC',
    })

    expect(ANALYTICS_WEEKS_DEFAULT).toBe(8)
  })

  test('reads the weeks from a query string and keeps the zone', () => {
    expect(
      projectAnalyticsQuerySchema.parse({ weeks: '26', tz: 'Europe/Kyiv' }),
    ).toEqual({ weeks: ANALYTICS_WEEKS_MAX, tz: 'Europe/Kyiv' })
  })

  test.each(['0', '27', '1.5', 'abc', '-1'])('rejects weeks=%s', (weeks) => {
    expect(projectAnalyticsQuerySchema.safeParse({ weeks }).success).toBe(false)
  })

  test('rejects an unknown time zone', () => {
    expect(projectAnalyticsQuerySchema.safeParse({ tz: 'Nope/Zone' }).success).toBe(
      false,
    )
  })
})

describe('projectAnalyticsResponseSchema', () => {
  test('accepts an empty project without sprints', () => {
    const body = { analytics: ANALYTICS }

    expect(projectAnalyticsResponseSchema.parse(body)).toEqual(body)
  })

  test('accepts the sprint block with an active sprint', () => {
    const sprints = {
      velocity: [
        { id: ID, number: 1, name: 'Sprint 1', startPoints: 13, completedPoints: 8 },
      ],
      active: {
        id: ID,
        number: 2,
        name: 'Sprint 2',
        burndown: {
          sprintId: ID,
          startPoints: 5,
          days: [{ date: '2026-12-07', scope: 5, remaining: 5, ideal: 4 }],
        },
      },
    }

    const body = { analytics: { ...ANALYTICS, sprints } }

    expect(projectAnalyticsResponseSchema.parse(body)).toEqual(body)
  })

  test('rejects a cycle time without the task count', () => {
    const cycleTime = { averageMinutes: 5, medianMinutes: 5 }

    const body = { analytics: { ...ANALYTICS, cycleTime } }

    expect(projectAnalyticsResponseSchema.safeParse(body).success).toBe(false)
  })
})
