import { describe, expect, test } from 'vitest'
import { searchParamTextSchema } from './search-param-text.schemas'

describe('searchParamTextSchema', () => {
  test('keeps a string', () => {
    expect(searchParamTextSchema.parse('text')).toBe('text')
  })

  test('reads a value the router parsed into a number or a boolean', () => {
    expect(searchParamTextSchema.parse(2026)).toBe('2026')
    expect(searchParamTextSchema.parse(true)).toBe('true')
  })

  test('rejects an object', () => {
    expect(searchParamTextSchema.safeParse({}).success).toBe(false)
  })
})
