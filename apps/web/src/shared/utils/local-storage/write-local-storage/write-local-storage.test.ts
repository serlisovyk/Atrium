import { afterEach, describe, expect, test, vi } from 'vitest'
import { writeLocalStorage } from './write-local-storage'

describe('writeLocalStorage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  test('stores the value', () => {
    writeLocalStorage('key', 'value')

    expect(localStorage.getItem('key')).toBe('value')
  })

  test('does not throw when the storage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(() => writeLocalStorage('key', 'value')).not.toThrow()
  })
})
