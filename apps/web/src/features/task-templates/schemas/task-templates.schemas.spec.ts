import { describe, expect, test } from 'vitest'
import {
  TASK_LABELS_MAX,
  TASK_TEMPLATE_NAME_MAX_LENGTH,
  TASK_TEMPLATE_TITLE_PREFIX_MAX_LENGTH,
} from '@atrium/shared'
import { taskTemplateFormSchema } from './task-templates.schemas'

const LABEL_ID = '3f9c1b7e-2d4a-4e8f-9a6b-1c5d7e9f0a11'

const VALUES = {
  name: 'Bug',
  titlePrefix: '',
  description: '',
  labelIds: [],
  priority: 'none',
  estimate: '',
  points: '',
}

function isAccepted(values: Record<string, unknown>) {
  return taskTemplateFormSchema.safeParse({ ...VALUES, ...values }).success
}

describe('taskTemplateFormSchema', () => {
  test('accepts a template with only a name and trims it', () => {
    expect(taskTemplateFormSchema.parse({ ...VALUES, name: '  Bug ' })).toEqual(
      VALUES,
    )
  })

  test('accepts every field filled', () => {
    expect(
      isAccepted({
        titlePrefix: 'Bug:',
        description: 'Steps to reproduce',
        labelIds: [LABEL_ID],
        priority: 'high',
        estimate: '1г 30хв',
        points: '5',
      }),
    ).toBe(true)
  })

  test('rejects an empty name and one over the limit', () => {
    expect(isAccepted({ name: '   ' })).toBe(false)
    expect(isAccepted({ name: 'a'.repeat(TASK_TEMPLATE_NAME_MAX_LENGTH) })).toBe(
      true,
    )
    expect(isAccepted({ name: 'a'.repeat(TASK_TEMPLATE_NAME_MAX_LENGTH + 1) })).toBe(
      false,
    )
  })

  test('rejects a prefix over the limit', () => {
    expect(
      isAccepted({
        titlePrefix: 'a'.repeat(TASK_TEMPLATE_TITLE_PREFIX_MAX_LENGTH),
      }),
    ).toBe(true)
    expect(
      isAccepted({
        titlePrefix: 'a'.repeat(TASK_TEMPLATE_TITLE_PREFIX_MAX_LENGTH + 1),
      }),
    ).toBe(false)
  })

  test('rejects an unknown priority and a points value that is not in the list', () => {
    expect(isAccepted({ priority: 'huge' })).toBe(false)
    expect(isAccepted({ points: '4' })).toBe(false)
  })

  test('rejects a label that is not an id', () => {
    expect(isAccepted({ labelIds: ['bug'] })).toBe(false)
  })

  test('accepts as many labels as a task can have and rejects one more', () => {
    const labelIds = (count: number) => Array.from({ length: count }, () => LABEL_ID)

    expect(isAccepted({ labelIds: labelIds(TASK_LABELS_MAX) })).toBe(true)
    expect(isAccepted({ labelIds: labelIds(TASK_LABELS_MAX + 1) })).toBe(false)
  })

  test('names the error of an estimate that is not valid', () => {
    const result = taskTemplateFormSchema.safeParse({ ...VALUES, estimate: 'soon' })

    expect(result.error?.issues.map(({ message }) => message)).toEqual(['INVALID'])
  })
})
