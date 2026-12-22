import { describe, expect, test } from 'vitest'
import { toFieldErrorCode } from '@/errors'
import { TIME_ENTRY_MAX_MINUTES, TIME_ENTRY_NOTE_MAX_LENGTH } from '../constants'
import {
  createTimeEntryRequestSchema,
  timeEntriesResponseSchema,
  timeEntryParamsSchema,
  timeEntryResponseSchema,
  timeEntrySchema,
  updateTimeEntryRequestSchema,
} from './time-entry.schemas'

const ID = '0195d6c0-0000-7000-8000-000000000001'

const OTHER_ID = '0195d6c0-0000-7000-8000-000000000002'

const ENTRY = {
  id: ID,
  taskId: OTHER_ID,
  author: { id: OTHER_ID, name: 'Ada', avatarUrl: null },
  date: '2026-12-11',
  minutes: 90,
  note: 'Review',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
}

function issuesOf(schema: typeof createTimeEntryRequestSchema, input: unknown) {
  const result = schema.safeParse(input)

  if (result.success) return {}

  return Object.fromEntries(
    result.error.issues.map((issue) => [
      issue.path.join('.'),
      toFieldErrorCode(issue),
    ]),
  )
}

describe('timeEntrySchema', () => {
  test('accepts an entry and one whose author is gone', () => {
    expect(timeEntrySchema.safeParse(ENTRY).success).toBe(true)
    expect(timeEntrySchema.safeParse({ ...ENTRY, author: null }).success).toBe(true)
  })

  test('rejects a date that is not a calendar day', () => {
    expect(
      timeEntrySchema.safeParse({ ...ENTRY, date: '2026-12-11T10:00' }).success,
    ).toBe(false)
  })

  test('wraps one entry and a list', () => {
    expect(timeEntryResponseSchema.safeParse({ entry: ENTRY }).success).toBe(true)
    const meta = { total: 1, page: 1, pageSize: 50 }

    expect(
      timeEntriesResponseSchema.safeParse({ entries: [ENTRY], ...meta }).success,
    ).toBe(true)
    expect(
      timeEntriesResponseSchema.safeParse({ entries: [], ...meta }).success,
    ).toBe(true)
    expect(timeEntriesResponseSchema.safeParse({ entries: [] }).success).toBe(false)
  })
})

describe('timeEntryParamsSchema', () => {
  test('takes the task number and the entry id', () => {
    expect(
      timeEntryParamsSchema.parse({
        slug: 'team',
        key: 'WEB',
        number: '12',
        entryId: ID,
      }),
    ).toEqual({ slug: 'team', key: 'WEB', number: 12, entryId: ID })
  })

  test('rejects an entry id that is not a uuid', () => {
    expect(
      timeEntryParamsSchema.safeParse({
        slug: 'team',
        key: 'WEB',
        number: '12',
        entryId: 'x',
      }).success,
    ).toBe(false)
  })
})

describe('createTimeEntryRequestSchema', () => {
  test('takes a day and minutes, the note is empty by default', () => {
    expect(
      createTimeEntryRequestSchema.parse({ date: '2026-12-11', minutes: 90 }),
    ).toEqual({ date: '2026-12-11', minutes: 90, note: '' })
  })

  test('trims the note and limits it', () => {
    const body = { date: '2026-12-11', minutes: 1 }

    expect(
      createTimeEntryRequestSchema.parse({ ...body, note: '  Review ' }).note,
    ).toBe('Review')
    expect(
      issuesOf(createTimeEntryRequestSchema, {
        ...body,
        note: 'a'.repeat(TIME_ENTRY_NOTE_MAX_LENGTH + 1),
      }),
    ).toEqual({ note: 'TOO_LONG' })
  })

  test('requires the day and the minutes', () => {
    expect(issuesOf(createTimeEntryRequestSchema, {})).toEqual({
      date: 'REQUIRED',
      minutes: 'REQUIRED',
    })
  })

  test.each(['11.12.2026', '2026-02-30', '2026-12-11T10:00:00Z', 5])(
    'rejects the day %s',
    (date) => {
      expect(
        issuesOf(createTimeEntryRequestSchema, { date, minutes: 5 }),
      ).toHaveProperty('date')
    },
  )

  test.each([0, -5, 1.5, '90', TIME_ENTRY_MAX_MINUTES + 1])(
    'rejects %s minutes',
    (minutes) => {
      expect(
        issuesOf(createTimeEntryRequestSchema, { date: '2026-12-11', minutes }),
      ).toHaveProperty('minutes')
    },
  )

  test('accepts one minute and a whole day', () => {
    for (const minutes of [1, TIME_ENTRY_MAX_MINUTES]) {
      expect(
        createTimeEntryRequestSchema.safeParse({ date: '2026-12-11', minutes })
          .success,
      ).toBe(true)
    }
  })

  test('does not take the author or the task from the client', () => {
    expect(
      createTimeEntryRequestSchema.parse({
        date: '2026-12-11',
        minutes: 5,
        authorId: ID,
        taskId: ID,
      }),
    ).toEqual({ date: '2026-12-11', minutes: 5, note: '' })
  })
})

describe('updateTimeEntryRequestSchema', () => {
  test('takes any of the fields', () => {
    expect(updateTimeEntryRequestSchema.parse({ minutes: 30 })).toEqual({
      minutes: 30,
    })
    expect(updateTimeEntryRequestSchema.parse({ note: '' })).toEqual({ note: '' })
    expect(updateTimeEntryRequestSchema.parse({ date: '2026-12-10' })).toEqual({
      date: '2026-12-10',
    })
  })

  test('needs at least one field', () => {
    expect(updateTimeEntryRequestSchema.safeParse({}).success).toBe(false)
  })

  test('keeps the limits of a new entry', () => {
    expect(updateTimeEntryRequestSchema.safeParse({ minutes: 0 }).success).toBe(
      false,
    )
    expect(updateTimeEntryRequestSchema.safeParse({ date: 'today' }).success).toBe(
      false,
    )
  })
})
