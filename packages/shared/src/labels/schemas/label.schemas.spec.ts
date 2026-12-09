import { describe, expect, test } from 'vitest'
import { LABEL_NAME_MAX_LENGTH } from '../constants'
import {
  createLabelRequestSchema,
  labelParamsSchema,
  labelResponseSchema,
  labelSchema,
  labelsResponseSchema,
  updateLabelRequestSchema,
} from './label.schemas'

const LABEL_ID = 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12'

const LABEL = { id: LABEL_ID, name: 'bug', color: 'red' }

describe('labelSchema', () => {
  test('accepts a label', () => {
    expect(labelSchema.parse(LABEL)).toEqual(LABEL)
  })

  test.each([
    ['an id that is not a uuid', { id: 'one' }],
    ['a colour outside the palette', { color: 'teal' }],
    ['a missing name', { name: undefined }],
  ])('rejects %s', (_label, change) => {
    expect(labelSchema.safeParse({ ...LABEL, ...change }).success).toBe(false)
  })
})

describe('createLabelRequestSchema', () => {
  test('defaults the colour to gray', () => {
    expect(createLabelRequestSchema.parse({ name: 'bug' })).toEqual({
      name: 'bug',
      color: 'gray',
    })
  })

  test('trims the name', () => {
    expect(createLabelRequestSchema.parse({ name: '  bug  ' }).name).toBe('bug')
  })

  test('accepts the longest name', () => {
    const result = createLabelRequestSchema.safeParse({
      name: 'n'.repeat(LABEL_NAME_MAX_LENGTH),
    })

    expect(result.success).toBe(true)
  })

  test.each([
    ['a missing name', {}],
    ['a blank name', { name: '   ' }],
    ['a name over 30 characters', { name: 'n'.repeat(LABEL_NAME_MAX_LENGTH + 1) }],
    ['an unknown colour', { name: 'bug', color: 'teal' }],
  ])('rejects %s', (_label, body) => {
    expect(createLabelRequestSchema.safeParse(body).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = createLabelRequestSchema.parse({
      name: 'bug',
      id: LABEL_ID,
      projectId: LABEL_ID,
    })

    expect(Object.keys(parsed).toSorted()).toEqual(['color', 'name'])
  })
})

describe('updateLabelRequestSchema', () => {
  test.each([
    { name: 'defect' },
    { color: 'blue' },
    { name: 'defect', color: 'blue' },
  ])('accepts %j', (body) => {
    expect(updateLabelRequestSchema.parse(body)).toEqual(body)
  })

  test.each([
    ['an empty body', {}],
    ['a blank name', { name: ' ' }],
    ['an unknown colour', { color: 'teal' }],
  ])('rejects %s', (_label, body) => {
    expect(updateLabelRequestSchema.safeParse(body).success).toBe(false)
  })
})

describe('labelParamsSchema', () => {
  test('accepts a slug, a key and an id', () => {
    const params = { slug: 'my-team', key: 'WEB', id: LABEL_ID }

    expect(labelParamsSchema.parse(params)).toEqual(params)
  })

  test.each([
    ['an id that is not a uuid', { slug: 'my-team', key: 'WEB', id: 'one' }],
    ['a missing id', { slug: 'my-team', key: 'WEB' }],
  ])('rejects %s', (_label, params) => {
    expect(labelParamsSchema.safeParse(params).success).toBe(false)
  })
})

describe('the response schemas', () => {
  test('wrap one label and a list of labels', () => {
    expect(labelResponseSchema.parse({ label: LABEL })).toEqual({ label: LABEL })
    expect(labelsResponseSchema.parse({ labels: [LABEL] })).toEqual({
      labels: [LABEL],
    })
  })
})
