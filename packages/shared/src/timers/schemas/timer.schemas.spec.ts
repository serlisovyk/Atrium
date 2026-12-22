import { describe, expect, test } from 'vitest'
import { timeEntrySchema } from '@/time-entries/schemas'
import {
  startTimerRequestSchema,
  startTimerResponseSchema,
  stopTimerResponseSchema,
  timerResponseSchema,
  timerSchema,
} from './timer.schemas'

const ID = '0195d6c0-0000-7000-8000-000000000001'

const OTHER_ID = '0195d6c0-0000-7000-8000-000000000002'

const TIMER = {
  id: ID,
  startedAt: '2026-12-11T10:00:00.000Z',
  date: '2026-12-11',
  task: {
    id: OTHER_ID,
    number: 12,
    title: 'Fix the login',
    projectId: ID,
    projectKey: 'WEB',
    workspaceSlug: 'my-team',
  },
}

const ENTRY = timeEntrySchema.parse({
  id: ID,
  taskId: OTHER_ID,
  author: { id: OTHER_ID, name: 'Ada', avatarUrl: null },
  date: '2026-12-11',
  minutes: 1800,
  note: '',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
})

describe('timerSchema', () => {
  test('accepts a timer with its task', () => {
    expect(timerSchema.parse(TIMER)).toEqual(TIMER)
  })

  test.each(['startedAt', 'date', 'task'])('rejects a timer without %s', (field) => {
    expect(timerSchema.safeParse({ ...TIMER, [field]: undefined }).success).toBe(
      false,
    )
  })

  test('rejects a date that is not a calendar day', () => {
    expect(timerSchema.safeParse({ ...TIMER, date: '2026-13-01' }).success).toBe(
      false,
    )
  })
})

describe('timerResponseSchema', () => {
  test('takes a timer and null', () => {
    expect(timerResponseSchema.parse({ timer: TIMER }).timer).toEqual(TIMER)
    expect(timerResponseSchema.parse({ timer: null }).timer).toBeNull()
  })

  test('requires the timer key', () => {
    expect(timerResponseSchema.safeParse({}).success).toBe(false)
  })
})

describe('startTimerRequestSchema', () => {
  test('takes the day of the client', () => {
    expect(startTimerRequestSchema.parse({ date: '2026-12-11' })).toEqual({
      date: '2026-12-11',
    })
  })

  test.each([{}, { date: '11.12.2026' }, { date: '2026-02-30' }, { date: 5 }])(
    'rejects %j',
    (body) => {
      expect(startTimerRequestSchema.safeParse(body).success).toBe(false)
    },
  )
})

describe('timer answers', () => {
  test('a start gives the timer and the entry that was saved, or null', () => {
    expect(
      startTimerResponseSchema.parse({ timer: TIMER, entry: ENTRY }).entry,
    ).toEqual(ENTRY)
    expect(
      startTimerResponseSchema.parse({ timer: TIMER, entry: null }).entry,
    ).toBeNull()
  })

  test('a stop gives the entry or null, and accepts a long one', () => {
    expect(stopTimerResponseSchema.parse({ entry: ENTRY }).entry?.minutes).toBe(1800)
    expect(stopTimerResponseSchema.parse({ entry: null }).entry).toBeNull()
  })
})
