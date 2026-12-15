import { describe, expect, test } from 'vitest'
import { getHelpText } from './get-help-text'

const TEXTS = {
  '../content/uk/start.md': 'uk start',
  '../content/en/start.md': 'en start',
  '../content/uk/board.md': 'uk board',
}

describe('getHelpText', () => {
  test('returns the text in the language', () => {
    expect(getHelpText('start', 'en', TEXTS)).toBe('en start')
    expect(getHelpText('start', 'uk', TEXTS)).toBe('uk start')
  })

  test('falls back to the Ukrainian text without a translation', () => {
    expect(getHelpText('board', 'en', TEXTS)).toBe('uk board')
  })

  test('is empty for a section without any text', () => {
    expect(getHelpText('tasks', 'en', TEXTS)).toBe('')
  })

  test('reads the real text of the first section in both languages', () => {
    expect(getHelpText('start', 'en')).toContain('## Create a project')
    expect(getHelpText('start', 'uk')).toContain('## Створіть проєкт')
  })
})
