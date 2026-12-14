import { describe, expect, test } from 'vitest'
import { helpSearchSchema } from './help.schemas'

describe('helpSearchSchema', () => {
  test('keeps a trimmed text', () => {
    expect(helpSearchSchema.parse({ q: ' статуси ' })).toEqual({ q: 'статуси' })
  })

  test('accepts an empty address', () => {
    expect(helpSearchSchema.parse({})).toEqual({})
  })

  test('reads a text the router parsed into a number', () => {
    expect(helpSearchSchema.parse({ q: 2026 })).toEqual({ q: '2026' })
  })

  test('drops an empty or too long text', () => {
    expect(helpSearchSchema.parse({ q: '  ' })).toEqual({})
    expect(helpSearchSchema.parse({ q: 'a'.repeat(101) })).toEqual({})
  })
})
