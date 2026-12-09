import { describe, expect, test } from 'vitest'
import { commentFormSchema, createTaskFormSchema } from './tasks.schemas'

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
