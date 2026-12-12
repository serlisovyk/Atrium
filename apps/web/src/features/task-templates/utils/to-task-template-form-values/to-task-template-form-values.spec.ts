import { describe, expect, test } from 'vitest'
import { BUG_LABEL } from '@features/labels/testing'
import { BUG_TEMPLATE, IDEA_TEMPLATE } from '@features/tasks/testing'
import { toTaskTemplateFormValues } from './to-task-template-form-values'

const UNITS = { hours: 'г', minutes: 'хв' }

describe('toTaskTemplateFormValues', () => {
  test('turns a template into the strings of the form', () => {
    expect(toTaskTemplateFormValues(BUG_TEMPLATE, UNITS, [BUG_LABEL])).toEqual({
      name: 'Баг',
      titlePrefix: 'Баг:',
      description: 'Кроки відтворення',
      labelIds: [BUG_LABEL.id],
      priority: 'high',
      estimate: '1г',
      points: '3',
    })
  })

  test('turns the missing estimate and points into empty strings', () => {
    expect(toTaskTemplateFormValues(IDEA_TEMPLATE, UNITS, [])).toMatchObject({
      estimate: '',
      points: '',
    })
  })

  test('leaves out a label that the project no longer has', () => {
    expect(toTaskTemplateFormValues(BUG_TEMPLATE, UNITS, []).labelIds).toEqual([])
  })
})
