import { afterEach, describe, expect, test, vi } from 'vitest'
import { removeLocalStorage } from './remove-local-storage'

describe('removeLocalStorage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  test('removes the value', () => {
    localStorage.setItem('key', 'value')

    removeLocalStorage('key')

    expect(localStorage.getItem('key')).toBeNull()
  })

  test('does not throw when the storage throws', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(() => removeLocalStorage('key')).not.toThrow()
  })
})
