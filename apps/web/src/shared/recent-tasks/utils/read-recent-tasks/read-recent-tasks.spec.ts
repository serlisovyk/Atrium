import { afterEach, describe, expect, test } from 'vitest'
import { getRecentTasksKey } from '../get-recent-tasks-key'
import { readRecentTasks } from './read-recent-tasks'

const USER_ID = 'user-1'

describe('readRecentTasks', () => {
  afterEach(() => localStorage.clear())

  test('reads the stored list', () => {
    const task = {
      workspaceSlug: 'ada-lab',
      projectKey: 'WEB',
      number: 3,
      title: 'Draw the footer',
      openedAt: 5,
    }

    localStorage.setItem(getRecentTasksKey(USER_ID), JSON.stringify([task]))

    expect(readRecentTasks(USER_ID)).toEqual([task])
  })

  test('is empty when nothing is stored', () => {
    expect(readRecentTasks(USER_ID)).toEqual([])
  })

  test('is empty for a value that is not a list of tasks', () => {
    localStorage.setItem(getRecentTasksKey(USER_ID), '[{"number":"3"}]')

    expect(readRecentTasks(USER_ID)).toEqual([])
  })
})
