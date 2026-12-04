import { describe, expect, test } from 'vitest'
import { detectLanguage } from './detect-language'

describe('detectLanguage', () => {
  test('uses a stored supported language', () => {
    expect(detectLanguage('en', ['uk-UA'])).toBe('en')
  })

  test('ignores a stored unknown value', () => {
    expect(detectLanguage('de', ['en-GB'])).toBe('en')
  })

  test('picks uk for uk-UA and en for en-GB', () => {
    expect(detectLanguage(null, ['uk-UA'])).toBe('uk')
    expect(detectLanguage(null, ['en-GB'])).toBe('en')
  })

  test('takes the first supported browser language', () => {
    expect(detectLanguage(null, ['de-DE', 'en-US', 'uk-UA'])).toBe('en')
  })

  test('matches browser languages case-insensitively', () => {
    expect(detectLanguage(null, ['UK-ua'])).toBe('uk')
    expect(detectLanguage(null, ['EN'])).toBe('en')
  })

  test('falls back to uk', () => {
    expect(detectLanguage(null, ['de-DE', 'fr-FR'])).toBe('uk')
    expect(detectLanguage(null, [])).toBe('uk')
  })
})
