import { describe, expect, test } from 'vitest'
import { auditSearchSchema } from './audit.schemas'

describe('auditSearchSchema', () => {
  test('keeps the page', () => {
    expect(auditSearchSchema.parse({ page: 3 })).toEqual({ page: 3 })
  })

  test('accepts an empty address', () => {
    expect(auditSearchSchema.parse({})).toEqual({})
  })

  test('reads a page given as text', () => {
    expect(auditSearchSchema.parse({ page: '2' })).toEqual({ page: 2 })
  })

  test.each([0, -1, 1.5, 'second', 10_001])('drops the page %s', (page) => {
    expect(auditSearchSchema.parse({ page })).toEqual({})
  })
})
