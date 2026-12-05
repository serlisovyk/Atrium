import { describe, expect, test } from 'vitest'
import { adminUsersQuerySchema } from './admin-users-query.schema'

describe('adminUsersQuerySchema', () => {
  test('defaults the first page of 20 accounts', () => {
    expect(adminUsersQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 })
  })

  test('reads the numbers of a query string', () => {
    const query = { searchTerm: 'ada', page: '3', pageSize: '50' }

    expect(adminUsersQuerySchema.parse(query)).toEqual({
      searchTerm: 'ada',
      page: 3,
      pageSize: 50,
    })
  })

  test('trims the search text', () => {
    expect(adminUsersQuerySchema.parse({ searchTerm: '  Ada  ' }).searchTerm).toBe(
      'Ada',
    )
  })

  test('treats a blank search text as none', () => {
    expect(
      adminUsersQuerySchema.parse({ searchTerm: '   ' }).searchTerm,
    ).toBeUndefined()
  })

  test.each([
    ['a page of 0', { page: '0' }],
    ['a page over 10000', { page: '10001' }],
    ['a fractional page', { page: '1.5' }],
    ['a page that is not a number', { page: 'abc' }],
    ['an empty page', { page: '' }],
    ['a page size of 0', { pageSize: '0' }],
    ['a page size over 100', { pageSize: '101' }],
    ['a search text over 100 characters', { searchTerm: 'x'.repeat(101) }],
  ])('rejects %s', (_label, query) => {
    expect(adminUsersQuerySchema.safeParse(query).success).toBe(false)
  })

  test.each([
    ['a page of 10000', { page: '10000' }],
    ['a page size of 100', { pageSize: '100' }],
    ['a search text of 100 characters', { searchTerm: 'x'.repeat(100) }],
  ])('accepts %s', (_label, query) => {
    expect(adminUsersQuerySchema.safeParse(query).success).toBe(true)
  })
})
