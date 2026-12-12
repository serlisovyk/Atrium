import { describe, expect, test } from 'vitest'
import { TODO_STATUS, BUG_TEMPLATE, IDEA_TEMPLATE } from '../../testing'
import { toTemplateTaskFormValues } from './to-template-task-form-values'

const UNITS = { hours: 'г', minutes: 'хв' }

const BUG_LABEL = {
  id: BUG_TEMPLATE.labelIds[0] ?? '',
  name: 'bug',
  color: 'red' as const,
}

describe('toTemplateTaskFormValues', () => {
  test('puts the fields of the template into the strings of the form', () => {
    expect(
      toTemplateTaskFormValues(BUG_TEMPLATE, TODO_STATUS.id, UNITS, [BUG_LABEL]),
    ).toEqual({
      title: '',
      description: 'Кроки відтворення',
      statusId: TODO_STATUS.id,
      assigneeId: '',
      priority: 'high',
      dueDate: '',
      estimate: '1г',
      points: '3',
      sprintId: '',
      labelIds: [BUG_LABEL.id],
    })
  })

  test('turns the missing estimate and points into empty strings', () => {
    expect(
      toTemplateTaskFormValues(IDEA_TEMPLATE, TODO_STATUS.id, UNITS, []),
    ).toMatchObject({ estimate: '', points: '', labelIds: [] })
  })

  test('leaves out a label that the project no longer has', () => {
    const values = toTemplateTaskFormValues(BUG_TEMPLATE, TODO_STATUS.id, UNITS, [])

    expect(values.labelIds).toEqual([])
  })
})
