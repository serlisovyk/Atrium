import { afterEach, describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { storage } from './local-storage'

const schema = z.enum(['a', 'b'])

function throwOn(method: 'getItem' | 'setItem' | 'removeItem') {
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new DOMException('blocked', 'SecurityError')
  })
}

describe('storage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  describe('read', () => {
    test('returns the stored value that matches the schema', () => {
      localStorage.setItem('key', 'a')

      expect(storage.read('key', schema)).toBe('a')
    })

    test('returns null when nothing is stored', () => {
      expect(storage.read('key', schema)).toBeNull()
    })

    test('returns null for a value the schema rejects', () => {
      localStorage.setItem('key', 'c')

      expect(storage.read('key', schema)).toBeNull()
    })

    test('returns null when the storage throws', () => {
      throwOn('getItem')

      expect(storage.read('key', schema)).toBeNull()
    })
  })

  describe('write', () => {
    test('stores the value', () => {
      storage.write('key', 'b')

      expect(storage.read('key', schema)).toBe('b')
    })

    test('does not throw when the storage throws', () => {
      throwOn('setItem')

      expect(() => storage.write('key', 'b')).not.toThrow()
    })
  })

  describe('remove', () => {
    test('removes the value', () => {
      localStorage.setItem('key', 'a')

      storage.remove('key')

      expect(localStorage.getItem('key')).toBeNull()
    })

    test('does not throw when the storage throws', () => {
      throwOn('removeItem')

      expect(() => storage.remove('key')).not.toThrow()
    })
  })
})
