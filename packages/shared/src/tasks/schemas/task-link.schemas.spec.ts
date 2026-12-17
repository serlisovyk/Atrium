import { describe, expect, test } from 'vitest'
import {
  createTaskLinkRequestSchema,
  taskDetailResponseSchema,
  taskLinkParamsSchema,
  taskLinksSchema,
} from './task-link.schemas'

const ID = '0195d6c0-0000-7000-8000-000000000001'

const LINK = { id: ID, key: 'WEB-3', title: 'Draw', statusCategory: 'started' }

const EMPTY_LINKS = {
  blocks: [],
  blockedBy: [],
  relates: [],
  duplicates: [],
  duplicatedBy: [],
}

describe('createTaskLinkRequestSchema', () => {
  test.each(['blocks', 'relates', 'duplicates'])('accepts the type %s', (type) => {
    expect(createTaskLinkRequestSchema.parse({ type, taskKey: 'WEB-12' })).toEqual({
      type,
      taskKey: 'WEB-12',
    })
  })

  test.each([
    ['no type', { taskKey: 'WEB-12' }],
    ['an unknown type', { type: 'follows', taskKey: 'WEB-12' }],
    ['no key', { type: 'blocks' }],
    ['a lowercase key', { type: 'blocks', taskKey: 'web-12' }],
    ['a key without a number', { type: 'blocks', taskKey: 'WEB' }],
    ['a key with a zero number', { type: 'blocks', taskKey: 'WEB-0' }],
    ['a key with a huge number', { type: 'blocks', taskKey: 'WEB-2147483648' }],
    ['a project key of one letter', { type: 'blocks', taskKey: 'W-1' }],
  ])('rejects %s', (_label, body) => {
    expect(createTaskLinkRequestSchema.safeParse(body).success).toBe(false)
  })
})

describe('taskLinkParamsSchema', () => {
  test('takes the task of the path and the id of a link', () => {
    expect(
      taskLinkParamsSchema.parse({
        slug: 'team',
        key: 'WEB',
        number: '4',
        linkId: ID,
      }),
    ).toEqual({ slug: 'team', key: 'WEB', number: 4, linkId: ID })
  })

  test('rejects a link id that is not a uuid', () => {
    const params = { slug: 'team', key: 'WEB', number: '4', linkId: '7' }

    expect(taskLinkParamsSchema.safeParse(params).success).toBe(false)
  })
})

describe('taskLinksSchema', () => {
  test('accepts the five groups', () => {
    expect(taskLinksSchema.parse({ ...EMPTY_LINKS, blocks: [LINK] })).toEqual({
      ...EMPTY_LINKS,
      blocks: [LINK],
    })
  })

  test('rejects a missing group and an item without a category', () => {
    const missing = { ...EMPTY_LINKS, duplicatedBy: undefined }

    expect(taskLinksSchema.safeParse(missing).success).toBe(false)
    expect(
      taskLinksSchema.safeParse({ ...EMPTY_LINKS, blocks: [{ id: ID }] }).success,
    ).toBe(false)
  })
})

describe('taskDetailResponseSchema', () => {
  test('rejects an answer without the links', () => {
    expect(taskDetailResponseSchema.safeParse({ task: {} }).success).toBe(false)
  })

  test('carries the flags of the caller on the task', () => {
    expect(taskDetailResponseSchema.shape.task.shape).toHaveProperty('isSaved')
    expect(taskDetailResponseSchema.shape.task.shape).toHaveProperty('isWatching')
    expect(taskDetailResponseSchema.shape.task.shape).toHaveProperty('watcherCount')
  })
})
