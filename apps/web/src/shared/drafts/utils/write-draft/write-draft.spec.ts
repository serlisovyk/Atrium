import { afterEach, describe, expect, test, vi } from 'vitest'
import { writeDraft } from './write-draft'

describe('writeDraft', () => {
  afterEach(() => {
    vi.useRealTimers()
    localStorage.clear()
  })

  test('stores the text with the time it was saved', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-14T10:00:00.000Z'))

    writeDraft('key', 'Hello')

    expect(JSON.parse(localStorage.getItem('key') ?? '')).toEqual({
      text: 'Hello',
      savedAt: Date.parse('2026-12-14T10:00:00.000Z'),
    })
  })

  test('removes the draft when the text is empty', () => {
    writeDraft('key', 'Hello')

    writeDraft('key', '')

    expect(localStorage.getItem('key')).toBeNull()
  })
})
