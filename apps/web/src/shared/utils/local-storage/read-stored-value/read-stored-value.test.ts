import { afterEach, describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { readStoredValue } from './read-stored-value'

const schema = z.enum(['a', 'b'])

describe('readStoredValue', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  test('returns the stored value that matches the schema', () => {
    localStorage.setItem('key', 'a')

    expect(readStoredValue('key', schema)).toBe('a')
  })

  test('returns null for a value the schema rejects', () => {
    localStorage.setItem('key', 'c')

    expect(readStoredValue('key', schema)).toBeNull()
  })

  test('returns null when nothing is stored', () => {
    expect(readStoredValue('key', schema)).toBeNull()
  })

  test('returns null when the storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(readStoredValue('key', schema)).toBeNull()
  })
})
