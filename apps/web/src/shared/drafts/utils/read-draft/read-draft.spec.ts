import { afterEach, describe, expect, test } from 'vitest'
import { writeDraft } from '../write-draft'
import { readDraft } from './read-draft'

describe('readDraft', () => {
  afterEach(() => localStorage.clear())

  test('returns the text that was written', () => {
    writeDraft('key', 'Hello')

    expect(readDraft('key')?.text).toBe('Hello')
  })

  test('returns null when nothing was written', () => {
    expect(readDraft('key')).toBeNull()
  })

  test('returns null for a value that is not a draft', () => {
    localStorage.setItem('key', 'Hello')

    expect(readDraft('key')).toBeNull()
  })
})
