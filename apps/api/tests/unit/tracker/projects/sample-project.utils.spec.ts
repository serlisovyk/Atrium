import { describe, expect, test } from 'vitest'
import { createProjectRequestSchema } from '@atrium/shared'
import { SAMPLE_KEYS } from '@modules/tracker/projects/sample/sample-project.constants'
import {
  toFreeSampleKeys,
  toSampleDueDate,
  toSampleStatusName,
} from '@modules/tracker/projects/sample/sample-project.utils'

describe('SAMPLE_KEYS', () => {
  test('are DEMO and DEMOA to DEMOZ, 27 valid project keys', () => {
    expect(SAMPLE_KEYS).toHaveLength(27)
    expect(SAMPLE_KEYS.slice(0, 3)).toEqual(['DEMO', 'DEMOA', 'DEMOB'])
    expect(SAMPLE_KEYS.at(-1)).toBe('DEMOZ')
    expect(
      SAMPLE_KEYS.every(
        (key) =>
          createProjectRequestSchema.safeParse({ name: 'Sample', key }).success,
      ),
    ).toBe(true)
  })
})

describe('toFreeSampleKeys', () => {
  test('lists every key when none is taken', () => {
    expect(toFreeSampleKeys([])).toEqual(SAMPLE_KEYS)
  })

  test('keeps the order and skips the taken keys', () => {
    expect(toFreeSampleKeys(['DEMO', 'DEMOB']).slice(0, 2)).toEqual([
      'DEMOA',
      'DEMOC',
    ])
  })

  test('ignores taken keys that are not sample keys', () => {
    expect(toFreeSampleKeys(['WEB', 'APP'])).toEqual(SAMPLE_KEYS)
  })

  test('is empty when all are taken', () => {
    expect(toFreeSampleKeys(SAMPLE_KEYS)).toEqual([])
  })
})

describe('toSampleDueDate', () => {
  const now = new Date('2026-12-16T22:30:00.000Z')

  test('is the date of the day counted from today', () => {
    expect(toSampleDueDate(0, now)).toBe('2026-12-16')
    expect(toSampleDueDate(5, now)).toBe('2026-12-21')
    expect(toSampleDueDate(-1, now)).toBe('2026-12-15')
  })

  test('is empty without a day', () => {
    expect(toSampleDueDate(undefined, now)).toBeUndefined()
  })
})

describe('toSampleStatusName', () => {
  test('is the default status name of the language', () => {
    expect(toSampleStatusName('en', 'doing')).toBe('In progress')
    expect(toSampleStatusName('uk', 'done')).not.toBe(
      toSampleStatusName('en', 'done'),
    )
  })
})
