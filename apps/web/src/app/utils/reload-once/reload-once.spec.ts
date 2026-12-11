import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { reloadOnce } from './reload-once'

const GUARD_MS = 10_000

describe('reloadOnce', () => {
  const reload = vi.fn()

  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('location', { reload })
    sessionStorage.clear()
    reload.mockClear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  test('reloads the page the first time', () => {
    expect(reloadOnce()).toBe(true)
    expect(reload).toHaveBeenCalledOnce()
  })

  test('does not reload again right after a reload', () => {
    reloadOnce()

    expect(reloadOnce()).toBe(false)
    expect(reload).toHaveBeenCalledOnce()
  })

  test('reloads again once the guard window has passed', () => {
    reloadOnce()
    vi.advanceTimersByTime(GUARD_MS + 1)

    expect(reloadOnce()).toBe(true)
    expect(reload).toHaveBeenCalledTimes(2)
  })

  test('does not reload when the storage cannot be written', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })

    expect(reloadOnce()).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })

  test('ignores a stamp that is not a time', () => {
    sessionStorage.setItem('atrium.reloadedAt', 'garbage')

    expect(reloadOnce()).toBe(true)
  })
})
