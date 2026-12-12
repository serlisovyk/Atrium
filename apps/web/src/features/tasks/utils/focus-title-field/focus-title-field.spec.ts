import { describe, expect, test } from 'vitest'
import { focusTitleField } from './focus-title-field'

const TITLE = { name: 'title', type: 'text', label: 'tasks.fields.title' } as const

const STATUS = {
  name: 'statusId',
  type: 'select',
  label: 'tasks.fields.status',
} as const

describe('focusTitleField', () => {
  test('marks the title field to take the focus and leaves the others as they are', () => {
    expect(focusTitleField([TITLE, STATUS])).toEqual([
      { ...TITLE, autoFocus: true },
      STATUS,
    ])
  })

  test('does not change the fields it was given', () => {
    focusTitleField([TITLE])

    expect(TITLE).not.toHaveProperty('autoFocus')
  })

  test('is an empty list for no fields', () => {
    expect(focusTitleField([])).toEqual([])
  })
})
