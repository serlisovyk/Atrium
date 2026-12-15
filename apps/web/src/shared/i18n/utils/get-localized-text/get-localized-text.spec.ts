import { describe, expect, test } from 'vitest'
import { getLocalizedText } from './get-localized-text'

const TEXTS = {
  '../content/uk/start.md': 'uk start',
  '../content/en/start.md': 'en start',
  '../content/uk/board.md': 'uk board',
}

describe('getLocalizedText', () => {
  test('returns the text in the language', () => {
    expect(getLocalizedText(TEXTS, 'start', 'en')).toBe('en start')
    expect(getLocalizedText(TEXTS, 'start', 'uk')).toBe('uk start')
  })

  test('falls back to the Ukrainian text without a translation', () => {
    expect(getLocalizedText(TEXTS, 'board', 'en')).toBe('uk board')
  })

  test('is empty for a name without any text', () => {
    expect(getLocalizedText(TEXTS, 'tasks', 'en')).toBe('')
  })
})
