import { describe, expect, test } from 'vitest'
import { CONTACT_TASK, FOOTER_TASK } from '../../testing'
import { toTaskFormValues } from './to-task-form-values'

const UNITS = { hours: 'г', minutes: 'хв' }

describe('toTaskFormValues', () => {
  test('turns a task into the strings of the form', () => {
    expect(toTaskFormValues(FOOTER_TASK, UNITS)).toEqual({
      title: 'Draw the footer',
      description: '',
      statusId: FOOTER_TASK.statusId,
      assigneeId: FOOTER_TASK.assigneeId,
      priority: 'high',
      dueDate: '2026-12-31',
      estimate: '1г 30хв',
      points: '',
      sprintId: '',
    })
  })

  test('puts the sprint of a task into the form', () => {
    const task = { ...FOOTER_TASK, sprintId: 'd0000000-0000-4000-8000-000000000001' }

    expect(toTaskFormValues(task, UNITS).sprintId).toBe(task.sprintId)
  })

  test('turns the points into text', () => {
    expect(toTaskFormValues({ ...FOOTER_TASK, points: 8 }, UNITS).points).toBe('8')
  })

  test('turns the missing values into empty strings', () => {
    expect(toTaskFormValues(CONTACT_TASK, UNITS)).toMatchObject({
      assigneeId: '',
      dueDate: '',
      estimate: '',
    })
  })
})
