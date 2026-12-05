import { afterEach, describe, expect, test, vi } from 'vitest'
import { readLocalStorage } from './read-local-storage'

describe('readLocalStorage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  test('returns the stored value', () => {
    localStorage.setItem('key', 'value')

    expect(readLocalStorage('key')).toBe('value')
  })

  test('returns null when nothing is stored', () => {
    expect(readLocalStorage('key')).toBeNull()
  })

  test('returns null when the storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(readLocalStorage('key')).toBeNull()
  })
})
