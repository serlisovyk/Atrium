import { describe, expect, test } from 'vitest'
import { SPRINT_VELOCITY_MAX } from '../constants'
import {
  burndownQuerySchema,
  burndownResponseSchema,
  velocityResponseSchema,
} from './sprint-chart.schemas'

const SPRINT_ID = 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12'

const VELOCITY_SPRINT = {
  id: SPRINT_ID,
  number: 1,
  name: 'Sprint 1',
  startPoints: 13,
  completedPoints: 8,
}

describe('velocityResponseSchema', () => {
  test('accepts the completed sprints with their points', () => {
    const body = { sprints: [VELOCITY_SPRINT] }

    expect(velocityResponseSchema.parse(body)).toEqual(body)
  })

  test('accepts no sprint', () => {
    expect(velocityResponseSchema.parse({ sprints: [] })).toEqual({ sprints: [] })
  })

  test('rejects more sprints than the chart shows', () => {
    const sprints = Array.from({ length: SPRINT_VELOCITY_MAX + 1 }, () => ({
      ...VELOCITY_SPRINT,
    }))

    expect(velocityResponseSchema.safeParse({ sprints }).success).toBe(false)
  })
})

describe('burndownQuerySchema', () => {
  test('defaults the time zone to UTC', () => {
    expect(burndownQuerySchema.parse({})).toEqual({ timeZone: 'UTC' })
  })

  test('accepts an IANA time zone', () => {
    expect(burndownQuerySchema.parse({ timeZone: 'Europe/Kyiv' })).toEqual({
      timeZone: 'Europe/Kyiv',
    })
  })

  test.each(['Mars/Base', '', 'UTC+2'])('rejects %j', (timeZone) => {
    expect(burndownQuerySchema.safeParse({ timeZone }).success).toBe(false)
  })
})

describe('burndownResponseSchema', () => {
  const DAY = { date: '2026-12-14', scope: 13, remaining: 8, ideal: 6.5 }

  test('accepts days with numbers and with null after today', () => {
    const body = {
      burndown: {
        sprintId: SPRINT_ID,
        startPoints: 13,
        days: [DAY, { ...DAY, date: '2026-12-15', scope: null, remaining: null }],
      },
    }

    expect(burndownResponseSchema.parse(body)).toEqual(body)
  })

  test('rejects a day that is not a date', () => {
    const body = {
      burndown: {
        sprintId: SPRINT_ID,
        startPoints: 13,
        days: [{ ...DAY, date: 'Monday' }],
      },
    }

    expect(burndownResponseSchema.safeParse(body).success).toBe(false)
  })
})
