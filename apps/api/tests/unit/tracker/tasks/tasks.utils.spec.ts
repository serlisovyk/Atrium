import { describe, expect, test } from 'vitest'
import {
  parseTaskKey,
  toParentIds,
  toSpentByTask,
  toTaskKey,
} from '@modules/tracker/tasks/tasks.utils'

describe('toTaskKey', () => {
  test('joins the project key and the number of a task', () => {
    expect(toTaskKey('WEB', 12)).toBe('WEB-12')
  })
})

describe('parseTaskKey', () => {
  test('splits the key of a task into the project key and the number', () => {
    expect(parseTaskKey('WEB-12')).toEqual({ projectKey: 'WEB', number: 12 })
  })
})

describe('toSpentByTask', () => {
  const PARENT_ID = '0195d6c0-0000-7000-8000-000000000010'

  const FIRST_SUBTASK_ID = '0195d6c0-0000-7000-8000-000000000011'

  const SECOND_SUBTASK_ID = '0195d6c0-0000-7000-8000-000000000012'

  const ALONE_ID = '0195d6c0-0000-7000-8000-000000000013'

  const SUBTASKS = [
    { id: FIRST_SUBTASK_ID, parentId: PARENT_ID },
    { id: SECOND_SUBTASK_ID, parentId: PARENT_ID },
  ]

  test('adds the entries of the subtasks to the parent only', () => {
    const sums = new Map([
      [PARENT_ID, 90],
      [FIRST_SUBTASK_ID, 30],
      [SECOND_SUBTASK_ID, 15],
    ])

    const spent = toSpentByTask([PARENT_ID, ALONE_ID], SUBTASKS, sums)

    expect(Object.fromEntries(spent)).toEqual({
      [PARENT_ID]: { spentMinutes: 90, spentWithSubtasksMinutes: 135 },
      [ALONE_ID]: { spentMinutes: 0, spentWithSubtasksMinutes: 0 },
    })
  })

  test('counts a subtask as its own and with nothing under it', () => {
    const sums = new Map([[FIRST_SUBTASK_ID, 30]])

    const spent = toSpentByTask([FIRST_SUBTASK_ID], [], sums)

    expect(spent.get(FIRST_SUBTASK_ID)).toEqual({
      spentMinutes: 30,
      spentWithSubtasksMinutes: 30,
    })
  })

  test('counts a parent that has no entries of its own', () => {
    const sums = new Map([[SECOND_SUBTASK_ID, 15]])

    const spent = toSpentByTask([PARENT_ID], SUBTASKS, sums)

    expect(spent.get(PARENT_ID)).toEqual({
      spentMinutes: 0,
      spentWithSubtasksMinutes: 15,
    })
  })
})

describe('toParentIds', () => {
  test('keeps each parent once, in order, and drops the empty ones', () => {
    expect(toParentIds(['a', null, 'b', 'a', null])).toEqual(['a', 'b'])
  })

  test('answers an empty list for no parents', () => {
    expect(toParentIds([null])).toEqual([])
  })
})
