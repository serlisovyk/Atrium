import { describe, expect, test } from 'vitest'
import { toTaskKey } from './to-task-key'

describe('toTaskKey', () => {
  test('takes the first word of the text, upper-cased', () => {
    expect(toTaskKey('web-12')).toBe('WEB-12')
    expect(toTaskKey('  WEB-12 Fix the menu ')).toBe('WEB-12')
  })

  test('gives nothing for an empty text', () => {
    expect(toTaskKey('')).toBe('')
    expect(toTaskKey('   ')).toBe('')
  })
})
