import { describe, expect, test } from 'vitest'
import { FOOTER_TASK, TODO_STATUS } from '../../testing'
import { toCreateSubtaskRequest } from './to-create-subtask-request'

describe('toCreateSubtaskRequest', () => {
  test('is a bare task under its parent, in the given status', () => {
    expect(
      toCreateSubtaskRequest({ title: 'Check' }, FOOTER_TASK.id, TODO_STATUS.id),
    ).toEqual({
      title: 'Check',
      description: '',
      statusId: TODO_STATUS.id,
      assigneeId: null,
      dueDate: null,
      estimateMinutes: null,
      priority: 'none',
      parentId: FOOTER_TASK.id,
      points: null,
      sprintId: null,
      labelIds: [],
    })
  })
})
