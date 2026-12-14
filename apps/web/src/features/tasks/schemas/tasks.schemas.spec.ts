import { describe, expect, test } from 'vitest'
import { TASK_LABELS_MAX } from '@atrium/shared'
import {
  commentFormSchema,
  createTaskFormSchema,
  estimateFormSchema,
  taskLinkFormSchema,
  templateTaskFormSchema,
} from './tasks.schemas'

const STATUS_ID = '3f9c1b7e-2d4a-4e8f-9a6b-1c5d7e9f0a11'
const ASSIGNEE_ID = '4c3f2e69-8d2a-4c3b-9f2d-2eab8c3a2d04'

const VALUES = {
  title: 'Fix the footer',
  statusId: STATUS_ID,
  assigneeId: '',
  priority: 'none',
  dueDate: '',
  estimate: '',
}

function messagesOf(values: Record<string, string>) {
  const result = createTaskFormSchema.safeParse({ ...VALUES, ...values })

  if (result.success) return []

  return result.error.issues.map(
    ({ path, message }) => `${path.join('.')}:${message}`,
  )
}

describe('createTaskFormSchema', () => {
  test('accepts a task with only a title and trims it', () => {
    expect(
      createTaskFormSchema.parse({ ...VALUES, title: '  Fix the footer ' }),
    ).toEqual(VALUES)
  })

  test('accepts every field filled', () => {
    expect(
      createTaskFormSchema.safeParse({
        title: 'Fix',
        statusId: STATUS_ID,
        assigneeId: ASSIGNEE_ID,
        priority: 'urgent',
        dueDate: '2026-12-31',
        estimate: '1г 30хв',
      }).success,
    ).toBe(true)
  })

  test('rejects an empty title and one over 200 characters', () => {
    expect(messagesOf({ title: '   ' })).toHaveLength(1)
    expect(messagesOf({ title: 'a'.repeat(201) })).toHaveLength(1)
  })

  test('rejects an unknown priority and a malformed date', () => {
    expect(messagesOf({ priority: 'huge' })).toHaveLength(1)
    expect(messagesOf({ dueDate: '31.12.2026' })).toHaveLength(1)
  })

  test.each([
    ['1h 10m', 'estimate:ESTIMATE_STEP'],
    ['41h', 'estimate:TOO_LONG'],
    ['soon', 'estimate:INVALID'],
  ])('names the error of the estimate %s', (estimate, message) => {
    expect(messagesOf({ estimate })).toEqual([message])
  })
})

describe('commentFormSchema', () => {
  test('trims the text', () => {
    expect(commentFormSchema.parse({ body: '  Done  ' })).toEqual({ body: 'Done' })
  })

  test('rejects a text that is empty or over 10 000 characters', () => {
    expect(commentFormSchema.safeParse({ body: '   ' }).success).toBe(false)
    expect(commentFormSchema.safeParse({ body: 'a'.repeat(10_001) }).success).toBe(
      false,
    )
  })
})

describe('estimateFormSchema', () => {
  test('accepts an empty estimate and a step of 30 minutes', () => {
    expect(estimateFormSchema.safeParse('').success).toBe(true)
    expect(estimateFormSchema.safeParse('1г 30хв').success).toBe(true)
  })

  test('names the error of an estimate that is not valid', () => {
    const result = estimateFormSchema.safeParse('soon')

    expect(result.error?.issues.map(({ message }) => message)).toEqual(['INVALID'])
  })
})

describe('templateTaskFormSchema', () => {
  const TEMPLATE_VALUES = {
    ...VALUES,
    description: '',
    points: '',
    sprintId: '',
    labelIds: [],
  }

  function isAccepted(values: Record<string, unknown>) {
    return templateTaskFormSchema.safeParse({ ...TEMPLATE_VALUES, ...values })
      .success
  }

  test('accepts the values of a template with every field empty', () => {
    expect(isAccepted({})).toBe(true)
  })

  test('accepts a point value, the labels and the estimate', () => {
    expect(
      isAccepted({
        points: '5',
        labelIds: [ASSIGNEE_ID, STATUS_ID],
        estimate: '1h',
      }),
    ).toBe(true)
  })

  test('rejects a points value that is not in the list', () => {
    expect(isAccepted({ points: '4' })).toBe(false)
  })

  test('accepts a sprint and the backlog and rejects a sprint that is not an id', () => {
    expect(isAccepted({ sprintId: STATUS_ID })).toBe(true)
    expect(isAccepted({ sprintId: '' })).toBe(true)
    expect(isAccepted({ sprintId: 'sprint' })).toBe(false)
  })

  test('rejects a label that is not an id', () => {
    expect(isAccepted({ labelIds: ['bug'] })).toBe(false)
  })

  test('accepts as many labels as a task can have and rejects one more', () => {
    const labelIds = (count: number) =>
      Array.from({ length: count }, () => STATUS_ID)

    expect(isAccepted({ labelIds: labelIds(TASK_LABELS_MAX) })).toBe(true)
    expect(isAccepted({ labelIds: labelIds(TASK_LABELS_MAX + 1) })).toBe(false)
  })

  test('rejects an empty title', () => {
    expect(isAccepted({ title: '   ' })).toBe(false)
  })
})

describe('taskLinkFormSchema', () => {
  const messages = (taskKey: string) => {
    const result = taskLinkFormSchema.safeParse({ group: 'blocks', taskKey })

    if (result.success) return []

    return result.error.issues.map(({ message }) => message)
  }

  test.each(['WEB-12', 'web-12', ' web-12 Fix the menu'])(
    'accepts a text that starts with a task key: %s',
    (taskKey) => {
      expect(messages(taskKey)).toEqual([])
    },
  )

  test('asks for a task when the text is empty', () => {
    expect(messages('')).toEqual(['REQUIRED'])
    expect(messages('   ')).toEqual(['REQUIRED'])
  })

  test.each(['menu', 'WEB-0', 'WEB12', 'W-1'])(
    'rejects a text that does not start with a task key: %s',
    (taskKey) => {
      expect(messages(taskKey)).toEqual(['INVALID'])
    },
  )

  test('rejects an unknown group', () => {
    expect(
      taskLinkFormSchema.safeParse({ group: 'parent', taskKey: 'WEB-1' }).success,
    ).toBe(false)
  })
})
