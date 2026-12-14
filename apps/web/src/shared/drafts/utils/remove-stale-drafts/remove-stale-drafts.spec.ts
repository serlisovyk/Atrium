import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { getDraftKey } from '../get-draft-key'
import { writeDraft } from '../write-draft'
import { removeStaleDrafts } from './remove-stale-drafts'

const DAY = 24 * 60 * 60 * 1000

const KEY = getDraftKey('user-1', 'task-1.comment')

describe('removeStaleDrafts', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
    localStorage.clear()
  })

  test('removes a draft older than seven days', () => {
    writeDraft(KEY, 'Hello')

    vi.setSystemTime(Date.now() + 7 * DAY + 1)
    removeStaleDrafts()

    expect(localStorage.getItem(KEY)).toBeNull()
  })

  test('keeps a draft of exactly seven days', () => {
    writeDraft(KEY, 'Hello')

    vi.setSystemTime(Date.now() + 7 * DAY)
    removeStaleDrafts()

    expect(localStorage.getItem(KEY)).not.toBeNull()
  })

  test('removes a stored value that is not a draft', () => {
    localStorage.setItem(KEY, 'not a draft')

    removeStaleDrafts()

    expect(localStorage.getItem(KEY)).toBeNull()
  })

  test('keeps the keys that are not drafts', () => {
    localStorage.setItem('atrium.theme', 'dark')

    vi.setSystemTime(Date.now() + 30 * DAY)
    removeStaleDrafts()

    expect(localStorage.getItem('atrium.theme')).toBe('dark')
  })
})
