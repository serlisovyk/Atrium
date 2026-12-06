import { describe, expect, test } from 'vitest'
import { adminUsersSearchSchema } from './admin.schemas'

describe('adminUsersSearchSchema', () => {
  test('keeps the search term and the page', () => {
    expect(adminUsersSearchSchema.parse({ searchTerm: 'ada', page: 3 })).toEqual({
      searchTerm: 'ada',
      page: 3,
    })
  })

  test('accepts an empty address', () => {
    expect(adminUsersSearchSchema.parse({})).toEqual({})
  })

  test('reads a page given as text', () => {
    expect(adminUsersSearchSchema.parse({ page: '2' })).toEqual({ page: 2 })
  })

  test.each([0, -1, 1.5, 'second', 10_001])('drops the page %s', (page) => {
    expect(adminUsersSearchSchema.parse({ page })).toEqual({})
  })

  test('reads a search term that the router parsed as a number', () => {
    expect(adminUsersSearchSchema.parse({ searchTerm: 5 })).toEqual({
      searchTerm: '5',
    })
  })

  test('drops a blank search term', () => {
    expect(adminUsersSearchSchema.parse({ searchTerm: '  ' })).toEqual({})
  })
})
