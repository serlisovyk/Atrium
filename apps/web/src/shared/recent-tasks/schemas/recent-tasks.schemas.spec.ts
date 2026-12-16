import { describe, expect, test } from 'vitest'
import { RECENT_TASKS_MAX } from '../constants'
import { recentTasksSchema } from './recent-tasks.schemas'

const TASK = {
  workspaceSlug: 'ada-lab',
  projectKey: 'WEB',
  number: 12,
  title: 'Draw the footer',
  openedAt: 5,
}

describe('recentTasksSchema', () => {
  test('parses a stored list', () => {
    expect(recentTasksSchema.parse(JSON.stringify([TASK]))).toEqual([TASK])
  })

  test('parses an empty list', () => {
    expect(recentTasksSchema.parse('[]')).toEqual([])
  })

  test.each([
    ['text that is not JSON', 'WEB-12'],
    ['JSON that is not a list', '{"number":12}'],
    ['a task with no title', JSON.stringify([{ ...TASK, title: undefined }])],
    ['a task with a fractional number', JSON.stringify([{ ...TASK, number: 1.5 }])],
    ['a task with no workspace', JSON.stringify([{ ...TASK, workspaceSlug: '' }])],
    [
      'a list longer than the cap',
      JSON.stringify(Array.from({ length: RECENT_TASKS_MAX + 1 }, () => TASK)),
    ],
  ])('rejects %s', (_name, stored) => {
    expect(recentTasksSchema.safeParse(stored).success).toBe(false)
  })
})
