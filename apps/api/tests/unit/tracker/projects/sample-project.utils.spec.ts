import { describe, expect, test } from 'vitest'
import { createProjectRequestSchema } from '@atrium/shared'
import { SAMPLE_KEYS } from '@modules/tracker/projects/sample/sample-project.constants'
import type {
  SampleIds,
  SampleTaskSpec,
} from '@modules/tracker/projects/sample/sample-project.types'
import {
  toFreeSampleKeys,
  toSampleDueDate,
  toSampleStatusName,
  toSampleTaskRequest,
} from '@modules/tracker/projects/sample/sample-project.utils'
import { PROJECT_KEY } from '@tests/support/constants'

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
    expect(toFreeSampleKeys([PROJECT_KEY, 'APP'])).toEqual(SAMPLE_KEYS)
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

describe('toSampleTaskRequest', () => {
  const ids: SampleIds = {
    userId: '0195d6c0-0000-7000-8000-0000000000a1',
    language: 'en',
    statuses: new Map([
      ['To do', '0195d6c0-0000-7000-8000-0000000000b1'],
      ['In progress', '0195d6c0-0000-7000-8000-0000000000b2'],
      ['Done', '0195d6c0-0000-7000-8000-0000000000b3'],
    ]),
    labels: new Map([['Guide', '0195d6c0-0000-7000-8000-0000000000c1']]),
    tasks: new Map([['Parent', '0195d6c0-0000-7000-8000-0000000000d1']]),
  }

  const spec: SampleTaskSpec = {
    title: 'Child',
    description: 'Text',
    status: 'doing',
    priority: 'high',
    estimate: 30,
    labels: ['Guide'],
    parent: 'Parent',
  }

  test('assigns the author and takes the ids of the status, the labels and the parent', () => {
    const request = toSampleTaskRequest(spec, ids)

    expect(request).toMatchObject({
      title: 'Child',
      description: 'Text',
      priority: 'high',
      assigneeId: ids.userId,
      estimateMinutes: 30,
      parentId: '0195d6c0-0000-7000-8000-0000000000d1',
      statusId: '0195d6c0-0000-7000-8000-0000000000b2',
      labelIds: ['0195d6c0-0000-7000-8000-0000000000c1'],
    })
  })

  test('creates a task that ends closed in the open status first', () => {
    const request = toSampleTaskRequest({ ...spec, status: 'done' }, ids)

    expect(request.statusId).toBe('0195d6c0-0000-7000-8000-0000000000b1')
  })

  test('leaves the parent and the labels empty when the task has none', () => {
    const bare: SampleTaskSpec = {
      title: 'Alone',
      description: 'Text',
      status: 'todo',
      priority: 'low',
    }

    const request = toSampleTaskRequest(bare, ids)

    expect(request.parentId).toBeNull()
    expect(request.labelIds).toBeUndefined()
  })

  test('fails on a name the sample does not have', () => {
    expect(() => toSampleTaskRequest({ ...spec, parent: 'Missing' }, ids)).toThrow(
      'Missing',
    )
  })
})
