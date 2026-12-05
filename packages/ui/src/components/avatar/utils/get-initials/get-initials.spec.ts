import { describe, expect, test } from 'vitest'
import { getInitials } from './get-initials'

describe('getInitials', () => {
  test('takes one letter from a single word', () => {
    expect(getInitials('Anna')).toBe('A')
  })

  test('takes the first letter of each of two words', () => {
    expect(getInitials('Anna Smith')).toBe('AS')
  })

  test('takes the first and the last word of a longer name', () => {
    expect(getInitials('Anna Maria Smith')).toBe('AS')
  })

  test('upper-cases the letters', () => {
    expect(getInitials('anna smith')).toBe('AS')
  })

  test('works with Cyrillic', () => {
    expect(getInitials('Сергій Лісовик')).toBe('СЛ')
    expect(getInitials('олена')).toBe('О')
  })

  test('ignores extra spaces and tabs', () => {
    expect(getInitials('  Anna \t  Smith  ')).toBe('AS')
  })

  test('gives nothing for an empty name', () => {
    expect(getInitials('')).toBe('')
    expect(getInitials('   ')).toBe('')
  })
})
