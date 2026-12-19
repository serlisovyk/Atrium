import { describe, expect, test } from 'vitest'
import { toContainsPattern } from '@modules/platform/audit/audit.utils'

describe('toContainsPattern', () => {
  test('wraps the text in wildcards', () => {
    expect(toContainsPattern('marta')).toBe('%marta%')
  })

  test('keeps a percent sign and an underscore of the text as plain characters', () => {
    expect(toContainsPattern('50%_off')).toBe(String.raw`%50\%\_off%`)
  })
})
