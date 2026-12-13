import { describe, expect, test } from 'vitest'
import type { MyTask } from '@atrium/shared'
import { STARTED_MY_TASK } from '../../testing'
import { compareMyTasks } from './compare-my-tasks'

function myTaskOf(key: string, dueDate: string | null): MyTask {
  return { ...STARTED_MY_TASK, task: { ...STARTED_MY_TASK.task, key, dueDate } }
}

function keysOf(myTasks: readonly MyTask[]) {
  return myTasks.toSorted(compareMyTasks).map(({ task }) => task.key)
}

describe('compareMyTasks', () => {
  test('puts the earlier deadline first', () => {
    const keys = keysOf([
      myTaskOf('WEB-1', '2026-12-20'),
      myTaskOf('WEB-2', '2026-12-10'),
    ])

    expect(keys).toEqual(['WEB-2', 'WEB-1'])
  })

  test('puts a task without a deadline after every task with one', () => {
    const keys = keysOf([
      myTaskOf('WEB-1', null),
      myTaskOf('WEB-2', '2030-01-01'),
      myTaskOf('WEB-3', '2026-12-10'),
    ])

    expect(keys).toEqual(['WEB-3', 'WEB-2', 'WEB-1'])
  })

  test('orders equal deadlines by the key, the numbers as numbers', () => {
    const keys = keysOf([
      myTaskOf('WEB-10', '2026-12-10'),
      myTaskOf('WEB-2', '2026-12-10'),
      myTaskOf('APP-7', '2026-12-10'),
    ])

    expect(keys).toEqual(['APP-7', 'WEB-2', 'WEB-10'])
  })

  test('orders tasks without a deadline by the key', () => {
    const keys = keysOf([myTaskOf('WEB-3', null), myTaskOf('WEB-1', null)])

    expect(keys).toEqual(['WEB-1', 'WEB-3'])
  })
})
