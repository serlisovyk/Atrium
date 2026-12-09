import { describe, expect, test } from 'vitest'
import {
  taskCommentParamsSchema,
  taskCommentRequestSchema,
  taskCommentResponseSchema,
  taskCommentSchema,
  taskCommentsQuerySchema,
  taskCommentsResponseSchema,
} from './task-comment.schemas'

const ID = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'
const DATE = '2026-12-09T10:00:00.000Z'

const comment = {
  id: ID,
  taskId: ID,
  authorId: ID,
  body: 'Looks **good**',
  createdAt: DATE,
  editedAt: null,
}

describe('taskCommentRequestSchema', () => {
  test('accepts a text and trims it', () => {
    expect(taskCommentRequestSchema.parse({ body: '  Done  ' })).toEqual({
      body: 'Done',
    })
  })

  test('accepts a text of exactly 10 000 characters', () => {
    expect(
      taskCommentRequestSchema.safeParse({ body: 'a'.repeat(10_000) }).success,
    ).toBe(true)
  })

  test.each([
    [{}],
    [{ body: '' }],
    [{ body: '   ' }],
    [{ body: 'a'.repeat(10_001) }],
    [{ body: 7 }],
  ])('rejects %j', (value) => {
    expect(taskCommentRequestSchema.safeParse(value).success).toBe(false)
  })
})

describe('taskCommentParamsSchema', () => {
  const params = { slug: 'team', key: 'WEB', number: '3', commentId: ID }

  test('reads the key, the number and the comment id', () => {
    expect(taskCommentParamsSchema.parse(params)).toMatchObject({
      key: 'WEB',
      number: 3,
      commentId: ID,
    })
  })

  test('rejects a comment id that is not a UUID', () => {
    expect(
      taskCommentParamsSchema.safeParse({ ...params, commentId: 'x' }).success,
    ).toBe(false)
  })
})

describe('taskCommentsQuerySchema', () => {
  test('defaults to the first page of 50', () => {
    expect(taskCommentsQuerySchema.parse({})).toEqual({ page: 1, pageSize: 50 })
  })

  test('coerces the strings of a query', () => {
    expect(taskCommentsQuerySchema.parse({ page: '2', pageSize: '100' })).toEqual({
      page: 2,
      pageSize: 100,
    })
  })

  test.each([
    [{ page: '0' }],
    [{ page: '10001' }],
    [{ pageSize: '0' }],
    [{ pageSize: '101' }],
    [{ page: 'a' }],
  ])('rejects %j', (value) => {
    expect(taskCommentsQuerySchema.safeParse(value).success).toBe(false)
  })
})

describe('taskCommentSchema', () => {
  test('accepts a comment, edited or not', () => {
    expect(taskCommentSchema.safeParse(comment).success).toBe(true)
    expect(taskCommentSchema.safeParse({ ...comment, editedAt: DATE }).success).toBe(
      true,
    )
  })

  test('rejects a comment without an author', () => {
    expect(taskCommentSchema.safeParse({ ...comment, authorId: null }).success).toBe(
      false,
    )
  })
})

describe('the comment responses', () => {
  test('wrap one comment', () => {
    expect(taskCommentResponseSchema.safeParse({ comment }).success).toBe(true)
  })

  test('wrap a page with its totals', () => {
    expect(
      taskCommentsResponseSchema.safeParse({
        comments: [comment],
        total: 1,
        page: 1,
        pageSize: 50,
      }).success,
    ).toBe(true)
  })
})
