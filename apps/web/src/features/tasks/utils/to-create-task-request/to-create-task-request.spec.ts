import { describe, expect, test } from 'vitest'
import { BUG_LABEL } from '@features/labels/testing'
import { REGULAR_MEMBER } from '@features/members/testing'
import { TODO_STATUS } from '../../testing'
import { toCreateTaskRequest } from './to-create-task-request'

const VALUES = {
  title: 'Fix the footer',
  description: '',
  statusId: TODO_STATUS.id,
  assigneeId: '',
  priority: 'none' as const,
  dueDate: '',
  estimate: '',
  points: '',
  sprintId: '',
  labelIds: [],
}

describe('toCreateTaskRequest', () => {
  test('sends every field, the empty ones as null or an empty list', () => {
    expect(toCreateTaskRequest(VALUES)).toEqual({
      title: 'Fix the footer',
      description: '',
      statusId: TODO_STATUS.id,
      assigneeId: null,
      dueDate: null,
      estimateMinutes: null,
      priority: 'none',
      points: null,
      sprintId: null,
      parentId: null,
      labelIds: [],
    })
  })

  test('keeps the filled values and reads the estimate and the points as numbers', () => {
    const request = toCreateTaskRequest({
      ...VALUES,
      description: 'Steps',
      assigneeId: REGULAR_MEMBER.userId,
      priority: 'high',
      dueDate: '2026-12-31',
      estimate: '1г 30хв',
      points: '5',
      sprintId: 'a0000000-0000-4000-8000-000000000001',
      labelIds: [BUG_LABEL.id],
    })

    expect(request).toMatchObject({
      description: 'Steps',
      assigneeId: REGULAR_MEMBER.userId,
      priority: 'high',
      dueDate: '2026-12-31',
      estimateMinutes: 90,
      points: 5,
      sprintId: 'a0000000-0000-4000-8000-000000000001',
      labelIds: [BUG_LABEL.id],
      statusId: TODO_STATUS.id,
    })
  })
})
