import { afterEach, expect, test } from 'vitest'
import { recordRecentTask } from '../record-recent-task'
import { removeAllRecentTasks } from './remove-all-recent-tasks'

afterEach(() => localStorage.clear())

test('removeAllRecentTasks removes the lists of every user and keeps the other keys', () => {
  const task = { workspaceSlug: 'ada-lab', projectKey: 'WEB', number: 1, title: 'A' }

  recordRecentTask('user-1', task)
  recordRecentTask('user-2', task)
  localStorage.setItem('atrium.theme', 'dark')
  localStorage.setItem('atrium.draft.user-1.task.comment', 'Hello')

  removeAllRecentTasks()

  expect(Object.keys(localStorage).toSorted()).toEqual([
    'atrium.draft.user-1.task.comment',
    'atrium.theme',
  ])
})
