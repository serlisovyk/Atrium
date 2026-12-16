import { afterEach, describe, expect, test } from 'vitest'
import { useSearchStore } from './search.store'

describe('useSearchStore', () => {
  afterEach(() => useSearchStore.setState({ isOpen: false, openCount: 0 }))

  test('opens and closes', () => {
    useSearchStore.getState().open()

    expect(useSearchStore.getState().isOpen).toBe(true)

    useSearchStore.getState().close()

    expect(useSearchStore.getState().isOpen).toBe(false)
  })

  test('counts an opening, not a second open of an open palette', () => {
    useSearchStore.getState().open()
    useSearchStore.getState().open()

    expect(useSearchStore.getState().openCount).toBe(1)

    useSearchStore.getState().close()
    useSearchStore.getState().open()

    expect(useSearchStore.getState().openCount).toBe(2)
  })
})
