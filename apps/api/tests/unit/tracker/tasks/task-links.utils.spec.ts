import { describe, expect, test } from 'vitest'
import type { TaskLinkViewRow } from '@modules/tracker/tasks/links/task-links.types'
import {
  toLinkEnds,
  toLinkGroup,
  toTaskLinks,
} from '@modules/tracker/tasks/links/task-links.utils'
import { PROJECT_KEY, UNKNOWN_ID } from '@tests/support/constants'

const LOW_ID = UNKNOWN_ID

const HIGH_ID = '0195d6c0-0000-7000-8000-000000000002'

const LINKED = {
  number: 3,
  title: 'Draw',
  projectId: LOW_ID,
  project: { key: PROJECT_KEY },
  status: { category: 'started' as const },
}

function viewRow(changes: Partial<TaskLinkViewRow>): TaskLinkViewRow {
  return {
    id: HIGH_ID,
    type: 'blocks',
    fromTaskId: LOW_ID,
    toTaskId: HIGH_ID,
    from: { ...LINKED, number: 3, title: 'First' },
    to: { ...LINKED, number: 7, title: 'Second' },
    ...changes,
  }
}

describe('toLinkEnds', () => {
  test('keeps the direction of a blocking link', () => {
    expect(toLinkEnds('blocks', HIGH_ID, LOW_ID)).toEqual({
      fromTaskId: HIGH_ID,
      toTaskId: LOW_ID,
    })
  })

  test('keeps the direction of a duplicate', () => {
    expect(toLinkEnds('duplicates', HIGH_ID, LOW_ID)).toEqual({
      fromTaskId: HIGH_ID,
      toTaskId: LOW_ID,
    })
  })

  test('puts the smaller id of a relation first from either side', () => {
    const ends = { fromTaskId: LOW_ID, toTaskId: HIGH_ID }

    expect(toLinkEnds('relates', LOW_ID, HIGH_ID)).toEqual(ends)
    expect(toLinkEnds('relates', HIGH_ID, LOW_ID)).toEqual(ends)
  })
})

describe('toLinkGroup', () => {
  test.each([
    ['blocks', true, 'blocks'],
    ['blocks', false, 'blockedBy'],
    ['relates', true, 'relates'],
    ['relates', false, 'relates'],
    ['duplicates', true, 'duplicates'],
    ['duplicates', false, 'duplicatedBy'],
  ] as const)(
    'puts a %s link seen from its from-end %s in %s',
    (type, isFrom, group) => {
      expect(toLinkGroup(type, isFrom)).toBe(group)
    },
  )
})

describe('toTaskLinks', () => {
  test('is empty in every group without links', () => {
    expect(toTaskLinks(LOW_ID, [])).toEqual({
      blocks: [],
      blockedBy: [],
      relates: [],
      duplicates: [],
      duplicatedBy: [],
    })
  })

  test('shows the other task, on the right side', () => {
    const row = viewRow({})

    expect(toTaskLinks(LOW_ID, [row]).blocks).toEqual([
      { id: HIGH_ID, key: 'WEB-7', title: 'Second', statusCategory: 'started' },
    ])
    expect(toTaskLinks(HIGH_ID, [row]).blockedBy).toEqual([
      { id: HIGH_ID, key: 'WEB-3', title: 'First', statusCategory: 'started' },
    ])
  })

  test('puts a relation in the same group for both tasks', () => {
    const row = viewRow({ type: 'relates' })

    expect(toTaskLinks(LOW_ID, [row]).relates).toHaveLength(1)
    expect(toTaskLinks(HIGH_ID, [row]).relates).toHaveLength(1)
  })

  test('names the project of the other task', () => {
    const row = viewRow({
      to: { ...LINKED, number: 2, project: { key: 'API' } },
    })

    expect(toTaskLinks(LOW_ID, [row]).blocks[0]?.key).toBe('API-2')
  })
})
