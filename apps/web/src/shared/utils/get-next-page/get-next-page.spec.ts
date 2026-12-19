import { describe, expect, test } from 'vitest'
import { getNextPage } from './get-next-page'

describe('getNextPage', () => {
  test('is the next number while some items are left', () => {
    expect(getNextPage({ page: 1, pageSize: 50, total: 51 })).toBe(2)
  })

  test.each([
    [{ page: 2, pageSize: 50, total: 100 }],
    [{ page: 1, pageSize: 50, total: 0 }],
    [{ page: 9, pageSize: 50, total: 10 }],
  ])('is undefined on the last page of %j', (meta) => {
    expect(getNextPage(meta)).toBeUndefined()
  })
})
