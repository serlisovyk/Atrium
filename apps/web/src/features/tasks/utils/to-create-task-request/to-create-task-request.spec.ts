import { describe, expect, test } from 'vitest'
import { REGULAR_MEMBER } from '@features/members/testing'
import { TODO_STATUS } from '../../testing'
import { toCreateTaskRequest } from './to-create-task-request'

const VALUES = {
  title: 'Fix the footer',
  statusId: TODO_STATUS.id,
  assigneeId: '',
  priority: 'none' as const,
  dueDate: '',
  estimate: '',
}

describe('toCreateTaskRequest', () => {
  test('turns the empty assignee, deadline and estimate into null', () => {
    expect(toCreateTaskRequest(VALUES)).toEqual({
      title: 'Fix the footer',
      description: '',
      statusId: TODO_STATUS.id,
      assigneeId: null,
      dueDate: null,
      estimateMinutes: null,
      priority: 'none',
      parentId: null,
      points: null,
      sprintId: null,
    })
  })

  test('keeps the filled values and reads the estimate in minutes', () => {
    const request = toCreateTaskRequest({
      ...VALUES,
      assigneeId: REGULAR_MEMBER.userId,
      priority: 'high',
      dueDate: '2026-12-31',
      estimate: '1г 30хв',
    })

    expect(request).toMatchObject({
      assigneeId: REGULAR_MEMBER.userId,
      priority: 'high',
      dueDate: '2026-12-31',
      estimateMinutes: 90,
      statusId: TODO_STATUS.id,
    })
  })
})
