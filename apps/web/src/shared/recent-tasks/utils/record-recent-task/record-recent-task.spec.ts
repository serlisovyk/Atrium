import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { RECENT_TASKS_MAX } from '../../constants'
import type { NewRecentTask } from '../../types'
import { getRecentTasksKey } from '../get-recent-tasks-key'
import { readRecentTasks } from '../read-recent-tasks'
import { recordRecentTask } from './record-recent-task'

const USER_ID = 'user-1'

function makeTask(number: number, overrides: Partial<NewRecentTask> = {}) {
  const task: NewRecentTask = {
    workspaceSlug: 'ada-lab',
    projectKey: 'WEB',
    number,
    title: `Task ${number}`,
    ...overrides,
  }

  return task
}

describe('recordRecentTask', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }))

  afterEach(() => {
    vi.useRealTimers()
    localStorage.clear()
  })

  test('stores the task with the time it was opened under the key of the user', () => {
    vi.setSystemTime(new Date('2026-12-16T10:00:00.000Z'))

    recordRecentTask(USER_ID, makeTask(1))

    expect(getRecentTasksKey(USER_ID)).toBe(`atrium.recent.${USER_ID}`)
    expect(
      JSON.parse(localStorage.getItem(getRecentTasksKey(USER_ID)) ?? ''),
    ).toEqual([{ ...makeTask(1), openedAt: Date.parse('2026-12-16T10:00:00.000Z') }])
  })

  test('puts the newest task first', () => {
    recordRecentTask(USER_ID, makeTask(1))
    recordRecentTask(USER_ID, makeTask(2))

    expect(readRecentTasks(USER_ID).map(({ number }) => number)).toEqual([2, 1])
  })

  test('moves a task opened again to the top and keeps the new title', () => {
    recordRecentTask(USER_ID, makeTask(1))
    recordRecentTask(USER_ID, makeTask(2))
    recordRecentTask(USER_ID, makeTask(1, { title: 'Renamed' }))

    const tasks = readRecentTasks(USER_ID)

    expect(tasks.map(({ number }) => number)).toEqual([1, 2])
    expect(tasks[0]?.title).toBe('Renamed')
  })

  test('tells the same number of another project or workspace apart', () => {
    recordRecentTask(USER_ID, makeTask(1))
    recordRecentTask(USER_ID, makeTask(1, { projectKey: 'API' }))
    recordRecentTask(USER_ID, makeTask(1, { workspaceSlug: 'study-group' }))

    expect(readRecentTasks(USER_ID)).toHaveLength(3)
  })

  test('keeps at most the cap, dropping the oldest', () => {
    for (let number = 1; number <= RECENT_TASKS_MAX + 2; number += 1) {
      recordRecentTask(USER_ID, makeTask(number))
    }

    const numbers = readRecentTasks(USER_ID).map((task) => task.number)

    expect(numbers).toHaveLength(RECENT_TASKS_MAX)
    expect(numbers[0]).toBe(RECENT_TASKS_MAX + 2)
    expect(numbers).not.toContain(1)
  })

  test('starts a new list over a broken stored value', () => {
    localStorage.setItem(getRecentTasksKey(USER_ID), 'not a list')

    recordRecentTask(USER_ID, makeTask(1))

    expect(readRecentTasks(USER_ID)).toHaveLength(1)
  })

  test('leaves the list of another user alone', () => {
    recordRecentTask('user-2', makeTask(7))
    recordRecentTask(USER_ID, makeTask(1))

    expect(readRecentTasks('user-2').map(({ number }) => number)).toEqual([7])
  })
})
