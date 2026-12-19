import { describe, expect, test } from 'vitest'
import { pageMetaSchema, pageQuerySchema } from './pagination.schemas'

describe('pageQuerySchema', () => {
  test('defaults to the first page of 50', () => {
    expect(pageQuerySchema.parse({})).toEqual({ page: 1, pageSize: 50 })
  })

  test('reads the numbers of a query string', () => {
    expect(pageQuerySchema.parse({ page: '2', pageSize: '100' })).toEqual({
      page: 2,
      pageSize: 100,
    })
  })

  test.each([
    [{ page: '0' }],
    [{ page: '10001' }],
    [{ page: 'x' }],
    [{ page: '1.5' }],
    [{ pageSize: '0' }],
    [{ pageSize: '101' }],
    [{ pageSize: 'x' }],
  ])('rejects %j', (value) => {
    expect(pageQuerySchema.safeParse(value).success).toBe(false)
  })
})

describe('pageMetaSchema', () => {
  test('accepts the numbers of a page, an empty one included', () => {
    const meta = { total: 0, page: 9, pageSize: 50 }

    expect(pageMetaSchema.parse(meta)).toEqual(meta)
  })

  test.each([[{ total: -1, page: 1, pageSize: 50 }], [{ page: 1, pageSize: 50 }]])(
    'rejects %j',
    (value) => {
      expect(pageMetaSchema.safeParse(value).success).toBe(false)
    },
  )
})
