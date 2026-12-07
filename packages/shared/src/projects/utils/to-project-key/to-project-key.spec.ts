import { describe, expect, test } from 'vitest'
import { toProjectKey } from './to-project-key'

describe('toProjectKey', () => {
  test.each([
    ['Atrium', 'ATR'],
    ['Сайт', 'SAI'],
    ['Website', 'WEB'],
    ['Єнот', 'YEN'],
  ])('takes the first three letters of the single word %s', (name, key) => {
    expect(toProjectKey(name)).toBe(key)
  })

  test.each([
    ['Mobile app', 'MA'],
    ['Мобільний застосунок', 'MZ'],
    ['Customer portal redesign', 'CPR'],
    ['one two three four five six seven', 'OTTFF'],
  ])('takes the first letters of the words of %s', (name, key) => {
    expect(toProjectKey(name)).toBe(key)
  })

  test('keeps a short single word whole', () => {
    expect(toProjectKey('Go')).toBe('GO')
  })

  test('skips words without a letter', () => {
    expect(toProjectKey('2026 Mobile app')).toBe('MA')
  })

  test('ignores digits and punctuation inside a word', () => {
    expect(toProjectKey('A1b2c3')).toBe('ABC')
  })

  test('ignores the apostrophe of a Ukrainian word', () => {
    expect(toProjectKey("Мар'яна")).toBe('MAR')
  })

  test.each([
    ['an empty name', ''],
    ['only spaces', '   '],
    ['only digits', '2026'],
    ['one letter', 'A'],
    ['an emoji', '😀'],
    ['one letter and a digit', 'a1'],
  ])('is an empty string for %s', (_label, name) => {
    expect(toProjectKey(name)).toBe('')
  })

  test('gives a key the key schema accepts', () => {
    expect(toProjectKey('Проєкт Atrium 2026')).toMatch(/^[A-Z]{2,5}$/)
  })
})
