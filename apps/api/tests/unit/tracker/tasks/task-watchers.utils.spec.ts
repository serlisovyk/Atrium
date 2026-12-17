import { describe, expect, test } from 'vitest'
import {
  toUserIds,
  toWatchStates,
} from '@modules/tracker/tasks/watchers/task-watchers.utils'

describe('toWatchStates', () => {
  test('gives the count of every task and marks the ones the caller watches', () => {
    const states = toWatchStates(
      [
        { taskId: 'first', _count: { _all: 3 } },
        { taskId: 'second', _count: { _all: 1 } },
      ],
      [{ taskId: 'first' }],
    )

    expect(states.get('first')).toEqual({ isWatching: true, watcherCount: 3 })
    expect(states.get('second')).toEqual({ isWatching: false, watcherCount: 1 })
  })

  test('has no entry for a task nobody watches', () => {
    expect(toWatchStates([], []).size).toBe(0)
  })
})

describe('toUserIds', () => {
  test('drops the missing people and the repeats, keeping the order', () => {
    expect(toUserIds(['bob', null, 'carol', 'bob'])).toEqual(['bob', 'carol'])
  })

  test('is empty for nobody', () => {
    expect(toUserIds([null])).toEqual([])
  })
})
