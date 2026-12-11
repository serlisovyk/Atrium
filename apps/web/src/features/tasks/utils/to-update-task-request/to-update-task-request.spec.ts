import { describe, expect, test } from 'vitest'
import { REGULAR_MEMBER } from '@features/members/testing'
import { FOOTER_TASK, IN_PROGRESS_STATUS } from '../../testing'
import type { TaskFormValues } from '../../types'
import { toTaskFormValues } from '../to-task-form-values'
import { toUpdateTaskRequest } from './to-update-task-request'

const UNITS = { hours: 'г', minutes: 'хв' }

const VALUES = toTaskFormValues(FOOTER_TASK, UNITS)

function update(changes: Partial<TaskFormValues>) {
  return toUpdateTaskRequest({ ...VALUES, ...changes }, FOOTER_TASK)
}

describe('toUpdateTaskRequest', () => {
  test('is empty when nothing changed', () => {
    expect(toUpdateTaskRequest(VALUES, FOOTER_TASK)).toEqual({})
  })

  test('keeps only the fields that changed', () => {
    expect(
      update({ title: 'New', statusId: IN_PROGRESS_STATUS.id, priority: 'low' }),
    ).toEqual({ title: 'New', statusId: IN_PROGRESS_STATUS.id, priority: 'low' })
  })

  test('turns an empty assignee, deadline and estimate into null', () => {
    expect(update({ assigneeId: '', dueDate: '', estimate: '' })).toEqual({
      assigneeId: null,
      dueDate: null,
      estimateMinutes: null,
    })
  })

  test('parses the estimate and the assignee', () => {
    expect(update({ estimate: '45m', assigneeId: REGULAR_MEMBER.userId })).toEqual({
      estimateMinutes: 45,
    })
  })

  test('sends the points as a number and an empty choice as null', () => {
    expect(update({ points: '5' })).toEqual({ points: 5 })
    expect(
      toUpdateTaskRequest({ ...VALUES, points: '' }, { ...FOOTER_TASK, points: 3 }),
    ).toEqual({ points: null })
  })

  test('sends a sprint and an empty choice as the backlog', () => {
    const sprintId = 'd0000000-0000-4000-8000-000000000001'

    expect(update({ sprintId })).toEqual({ sprintId })
    expect(
      toUpdateTaskRequest({ ...VALUES, sprintId: '' }, { ...FOOTER_TASK, sprintId }),
    ).toEqual({ sprintId: null })
  })

  test('sends the description', () => {
    expect(update({ description: 'Notes' })).toEqual({ description: 'Notes' })
  })
})
