import { describe, expect, test } from 'vitest'
import { getCurrentLanguage } from './get-current-language'

describe('getCurrentLanguage', () => {
  test('matches a region code', () => {
    expect(getCurrentLanguage('en-US')).toBe('en')
  })

  test('falls back to the default', () => {
    expect(getCurrentLanguage('de')).toBe('uk')
  })
})
