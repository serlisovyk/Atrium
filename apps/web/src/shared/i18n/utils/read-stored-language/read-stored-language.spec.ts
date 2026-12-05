import { afterEach, describe, expect, test, vi } from 'vitest'
import { LANGUAGE_STORAGE_KEY } from '../../constants'
import { readStoredLanguage } from './read-stored-language'

describe('readStoredLanguage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  test('returns the stored value', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en')

    expect(readStoredLanguage()).toBe('en')
  })

  test('returns null when nothing is stored', () => {
    expect(readStoredLanguage()).toBeNull()
  })

  test('returns null for a language it does not know', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'de')

    expect(readStoredLanguage()).toBeNull()
  })

  test('returns null when the storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(readStoredLanguage()).toBeNull()
  })
})
