import { describe, expect, test } from 'vitest'
import { helpSearchSchema } from './help.schemas'

describe('helpSearchSchema', () => {
  test('keeps a trimmed text', () => {
    expect(helpSearchSchema.parse({ searchTerm: ' статуси ' })).toEqual({
      searchTerm: 'статуси',
    })
  })

  test('accepts an empty address', () => {
    expect(helpSearchSchema.parse({})).toEqual({})
  })

  test('reads a text the router parsed into a number', () => {
    expect(helpSearchSchema.parse({ searchTerm: 2026 })).toEqual({
      searchTerm: '2026',
    })
  })

  test('drops an empty or too long text', () => {
    expect(helpSearchSchema.parse({ searchTerm: '  ' })).toEqual({})
    expect(helpSearchSchema.parse({ searchTerm: 'a'.repeat(101) })).toEqual({})
  })
})
