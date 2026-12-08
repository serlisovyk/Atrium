import { describe, expect, test } from 'vitest'
import { formatStep } from './format-step'

describe('formatStep', () => {
  test('prints the letter printed on a key code', () => {
    expect(formatStep({ code: 'KeyG' }, false)).toBe('G')
  })

  test('prints a typed character as it is', () => {
    expect(formatStep({ key: '?', code: 'Slash' }, false)).toBe('?')
  })

  test('prints Ctrl with the letter, and the command sign on a Mac', () => {
    expect(formatStep({ code: 'KeyB', withMod: true }, false)).toBe('Ctrl+B')
    expect(formatStep({ code: 'KeyB', withMod: true }, true)).toBe('⌘B')
  })
})
