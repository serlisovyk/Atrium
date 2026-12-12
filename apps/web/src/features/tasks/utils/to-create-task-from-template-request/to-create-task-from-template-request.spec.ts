import { describe, expect, test } from 'vitest'
import { REGULAR_MEMBER } from '@features/members/testing'
import { BUG_LABEL } from '@features/labels/testing'
import { TODO_STATUS } from '../../testing'
import { toCreateTaskFromTemplateRequest } from './to-create-task-from-template-request'

const VALUES = {
  title: 'Login fails',
  description: '',
  statusId: TODO_STATUS.id,
  assigneeId: '',
  priority: 'none' as const,
  dueDate: '',
  estimate: '',
  points: '',
  labelIds: [],
}

describe('toCreateTaskFromTemplateRequest', () => {
  test('sends every field, the empty ones as null or an empty list', () => {
    expect(toCreateTaskFromTemplateRequest(VALUES)).toEqual({
      title: 'Login fails',
      description: '',
      statusId: TODO_STATUS.id,
      assigneeId: null,
      dueDate: null,
      estimateMinutes: null,
      priority: 'none',
      points: null,
      labelIds: [],
    })
  })

  test('keeps the filled values and reads the estimate and the points as numbers', () => {
    const request = toCreateTaskFromTemplateRequest({
      ...VALUES,
      description: 'Steps',
      assigneeId: REGULAR_MEMBER.userId,
      priority: 'high',
      dueDate: '2026-12-31',
      estimate: '1г 30хв',
      points: '5',
      labelIds: [BUG_LABEL.id],
    })

    expect(request).toMatchObject({
      description: 'Steps',
      assigneeId: REGULAR_MEMBER.userId,
      priority: 'high',
      dueDate: '2026-12-31',
      estimateMinutes: 90,
      points: 5,
      labelIds: [BUG_LABEL.id],
    })
  })
})
