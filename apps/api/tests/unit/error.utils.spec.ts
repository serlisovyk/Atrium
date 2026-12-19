import { describe, expect, test } from 'vitest'
import { toErrorReason } from '@shared/utils'

describe('toErrorReason', () => {
  test('answers the message of an error', () => {
    expect(toErrorReason(new Error('connection refused'))).toBe('connection refused')
  })

  test('answers the name of an error without a message', () => {
    expect(toErrorReason(new TypeError())).toBe('TypeError')
  })

  test.each([
    ['a string', 'boom', 'boom'],
    ['undefined', undefined, 'undefined'],
    ['an object', { code: 1 }, '[object Object]'],
  ])('writes %s as text', (_name, value, expected) => {
    expect(toErrorReason(value)).toBe(expected)
  })
})
