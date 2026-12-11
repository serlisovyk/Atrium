import { describe, expect, test } from 'vitest'
import {
  TASK_TEMPLATE_NAME_MAX_LENGTH,
  TASK_TEMPLATE_TITLE_PREFIX_MAX_LENGTH,
} from '../constants'
import {
  createTaskFromTemplateRequestSchema,
  createTaskTemplateRequestSchema,
  taskTemplateParamsSchema,
  taskTemplateResponseSchema,
  taskTemplateSchema,
  taskTemplatesResponseSchema,
  updateTaskTemplateRequestSchema,
} from './task-template.schemas'

const ID = 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12'

const TEMPLATE = {
  id: ID,
  name: 'Bug',
  titlePrefix: 'Bug:',
  description: 'Steps to reproduce',
  labelIds: [ID],
  priority: 'high',
  estimateMinutes: 60,
  points: 3,
}

describe('taskTemplateSchema', () => {
  test('accepts a template', () => {
    expect(taskTemplateSchema.parse(TEMPLATE)).toEqual(TEMPLATE)
  })

  test.each([
    ['an id that is not a uuid', { id: 'one' }],
    ['an unknown priority', { priority: 'critical' }],
    ['a label id that is not a uuid', { labelIds: ['one'] }],
  ])('rejects %s', (_label, change) => {
    expect(taskTemplateSchema.safeParse({ ...TEMPLATE, ...change }).success).toBe(
      false,
    )
  })
})

describe('createTaskTemplateRequestSchema', () => {
  test('fills the defaults', () => {
    expect(createTaskTemplateRequestSchema.parse({ name: 'Bug' })).toEqual({
      name: 'Bug',
      titlePrefix: '',
      description: '',
      labelIds: [],
      priority: 'none',
      estimateMinutes: null,
      points: null,
    })
  })

  test('trims the name and the prefix', () => {
    const parsed = createTaskTemplateRequestSchema.parse({
      name: '  Bug  ',
      titlePrefix: ' Bug: ',
    })

    expect(parsed).toMatchObject({ name: 'Bug', titlePrefix: 'Bug:' })
  })

  test.each([
    ['a missing name', {}],
    ['a blank name', { name: '  ' }],
    [
      'a name that is too long',
      { name: 'n'.repeat(TASK_TEMPLATE_NAME_MAX_LENGTH + 1) },
    ],
    [
      'a prefix that is too long',
      {
        name: 'Bug',
        titlePrefix: 'p'.repeat(TASK_TEMPLATE_TITLE_PREFIX_MAX_LENGTH + 1),
      },
    ],
    ['an unknown priority', { name: 'Bug', priority: 'critical' }],
    ['points outside the scale', { name: 'Bug', points: 4 }],
    ['an estimate off the step', { name: 'Bug', estimateMinutes: 20 }],
    ['a label id that is not a uuid', { name: 'Bug', labelIds: ['one'] }],
  ])('rejects %s', (_label, body) => {
    expect(createTaskTemplateRequestSchema.safeParse(body).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = createTaskTemplateRequestSchema.parse({
      name: 'Bug',
      id: ID,
      projectId: ID,
      nameKey: 'x',
    })

    expect(Object.keys(parsed).toSorted()).toEqual([
      'description',
      'estimateMinutes',
      'labelIds',
      'name',
      'points',
      'priority',
      'titlePrefix',
    ])
  })
})

describe('updateTaskTemplateRequestSchema', () => {
  test.each([
    { name: 'Defect' },
    { titlePrefix: '' },
    { labelIds: [] },
    { estimateMinutes: null, points: null },
  ])('accepts %j', (body) => {
    expect(updateTaskTemplateRequestSchema.parse(body)).toEqual(body)
  })

  test.each([
    ['an empty body', {}],
    ['a blank name', { name: ' ' }],
    ['points outside the scale', { points: 4 }],
  ])('rejects %s', (_label, body) => {
    expect(updateTaskTemplateRequestSchema.safeParse(body).success).toBe(false)
  })
})

describe('createTaskFromTemplateRequestSchema', () => {
  test('needs only a title and leaves the other fields absent', () => {
    expect(createTaskFromTemplateRequestSchema.parse({ title: ' Login ' })).toEqual({
      title: 'Login',
    })
  })

  test('keeps a null and an empty list that the client sent', () => {
    const body = { title: 'Login', estimateMinutes: null, labelIds: [] }

    expect(createTaskFromTemplateRequestSchema.parse(body)).toEqual(body)
  })

  test.each([
    ['a missing title', {}],
    ['a blank title', { title: ' ' }],
    ['an unknown priority', { title: 'Login', priority: 'critical' }],
  ])('rejects %s', (_label, body) => {
    expect(createTaskFromTemplateRequestSchema.safeParse(body).success).toBe(false)
  })
})

describe('taskTemplateParamsSchema', () => {
  test('accepts a slug, a key and an id', () => {
    const params = { slug: 'my-team', key: 'WEB', id: ID }

    expect(taskTemplateParamsSchema.parse(params)).toEqual(params)
  })

  test('rejects an id that is not a uuid', () => {
    const params = { slug: 'my-team', key: 'WEB', id: 'one' }

    expect(taskTemplateParamsSchema.safeParse(params).success).toBe(false)
  })
})

describe('the response schemas', () => {
  test('wrap one template and a list of templates', () => {
    expect(taskTemplateResponseSchema.parse({ template: TEMPLATE })).toEqual({
      template: TEMPLATE,
    })
    expect(taskTemplatesResponseSchema.parse({ templates: [TEMPLATE] })).toEqual({
      templates: [TEMPLATE],
    })
  })
})
