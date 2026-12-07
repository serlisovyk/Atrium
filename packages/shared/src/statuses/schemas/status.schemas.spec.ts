import { describe, expect, test } from 'vitest'
import { STATUS_NAME_MAX_LENGTH } from '../constants'
import {
  createStatusRequestSchema,
  deleteStatusQuerySchema,
  statusCategorySchema,
  statusColorSchema,
  statusParamsSchema,
  statusPositionRequestSchema,
  statusResponseSchema,
  statusSchema,
  statusesResponseSchema,
  updateStatusRequestSchema,
} from './status.schemas'

const STATUS_ID = 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12'

const OTHER_ID = '0195d6c0-0000-7000-8000-000000000001'

const STATUS = {
  id: STATUS_ID,
  name: 'In progress',
  color: 'yellow',
  category: 'started',
}

describe('statusCategorySchema', () => {
  test.each(['backlog', 'unstarted', 'started', 'done', 'canceled'])(
    'accepts %s',
    (category) => {
      expect(statusCategorySchema.parse(category)).toBe(category)
    },
  )

  test.each(['open', 'Done', '', 'cancelled'])('rejects %s', (category) => {
    expect(statusCategorySchema.safeParse(category).success).toBe(false)
  })
})

describe('statusColorSchema', () => {
  test.each(['gray', 'blue', 'green', 'yellow', 'orange', 'red', 'purple', 'pink'])(
    'accepts %s',
    (color) => {
      expect(statusColorSchema.parse(color)).toBe(color)
    },
  )

  test.each(['#ff0000', 'teal', 'Gray', ''])('rejects %s', (color) => {
    expect(statusColorSchema.safeParse(color).success).toBe(false)
  })
})

describe('statusSchema', () => {
  test('accepts a status', () => {
    expect(statusSchema.parse(STATUS)).toEqual(STATUS)
  })

  test.each([
    ['an id that is not a uuid', { id: 'one' }],
    ['an unknown colour', { color: 'teal' }],
    ['an unknown category', { category: 'open' }],
    ['a missing name', { name: undefined }],
  ])('rejects %s', (_label, change) => {
    expect(statusSchema.safeParse({ ...STATUS, ...change }).success).toBe(false)
  })
})

describe('createStatusRequestSchema', () => {
  test('defaults the colour to gray', () => {
    expect(
      createStatusRequestSchema.parse({ name: 'QA', category: 'started' }),
    ).toEqual({ name: 'QA', color: 'gray', category: 'started' })
  })

  test('trims the name', () => {
    const parsed = createStatusRequestSchema.parse({
      name: '  QA  ',
      color: 'pink',
      category: 'started',
    })

    expect(parsed.name).toBe('QA')
  })

  test('accepts the longest name', () => {
    const result = createStatusRequestSchema.safeParse({
      name: 'n'.repeat(STATUS_NAME_MAX_LENGTH),
      category: 'done',
    })

    expect(result.success).toBe(true)
  })

  test.each([
    ['a missing name', { name: undefined }],
    ['a blank name', { name: '   ' }],
    ['a name over the limit', { name: 'n'.repeat(STATUS_NAME_MAX_LENGTH + 1) }],
    ['a missing category', { category: undefined }],
    ['an unknown category', { category: 'open' }],
    ['an unknown colour', { color: 'teal' }],
  ])('rejects %s', (_label, change) => {
    const body = { name: 'QA', category: 'started', ...change }

    expect(createStatusRequestSchema.safeParse(body).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = createStatusRequestSchema.parse({
      name: 'QA',
      category: 'started',
      id: STATUS_ID,
      rank: 'V',
      projectId: STATUS_ID,
    })

    expect(Object.keys(parsed).toSorted()).toEqual(['category', 'color', 'name'])
  })
})

describe('updateStatusRequestSchema', () => {
  test.each([
    { name: 'Testing' },
    { color: 'red' },
    { category: 'done' },
    { name: 'Testing', color: 'red', category: 'done' },
  ])('accepts %j', (body) => {
    expect(updateStatusRequestSchema.parse(body)).toEqual(body)
  })

  test.each([
    ['an empty body', {}],
    ['a blank name', { name: ' ' }],
    ['an unknown colour', { color: 'teal' }],
    ['an unknown category', { category: 'open' }],
  ])('rejects %s', (_label, body) => {
    expect(updateStatusRequestSchema.safeParse(body).success).toBe(false)
  })
})

describe('statusPositionRequestSchema', () => {
  test('accepts the id of a status', () => {
    expect(statusPositionRequestSchema.parse({ afterId: OTHER_ID })).toEqual({
      afterId: OTHER_ID,
    })
  })

  test('accepts null for the first place', () => {
    expect(statusPositionRequestSchema.parse({ afterId: null })).toEqual({
      afterId: null,
    })
  })

  test.each([
    ['a missing afterId', {}],
    ['an afterId that is not a uuid', { afterId: 'one' }],
  ])('rejects %s', (_label, body) => {
    expect(statusPositionRequestSchema.safeParse(body).success).toBe(false)
  })
})

describe('deleteStatusQuerySchema', () => {
  test('accepts no moveTo', () => {
    expect(deleteStatusQuerySchema.parse({})).toEqual({})
  })

  test('accepts the id of a status', () => {
    expect(deleteStatusQuerySchema.parse({ moveTo: OTHER_ID })).toEqual({
      moveTo: OTHER_ID,
    })
  })

  test('rejects a moveTo that is not a uuid', () => {
    expect(deleteStatusQuerySchema.safeParse({ moveTo: 'one' }).success).toBe(false)
  })
})

describe('statusParamsSchema', () => {
  test('accepts a slug, a key and an id', () => {
    const params = { slug: 'my-team', key: 'WEB', id: STATUS_ID }

    expect(statusParamsSchema.parse(params)).toEqual(params)
  })

  test.each([
    ['a lowercase key', { slug: 'my-team', key: 'web', id: STATUS_ID }],
    ['an id that is not a uuid', { slug: 'my-team', key: 'WEB', id: 'one' }],
    ['a missing id', { slug: 'my-team', key: 'WEB' }],
  ])('rejects %s', (_label, params) => {
    expect(statusParamsSchema.safeParse(params).success).toBe(false)
  })
})

describe('the response schemas', () => {
  test('wrap one status and a list of statuses', () => {
    expect(statusResponseSchema.parse({ status: STATUS })).toEqual({
      status: STATUS,
    })
    expect(statusesResponseSchema.parse({ statuses: [STATUS] })).toEqual({
      statuses: [STATUS],
    })
  })
})
