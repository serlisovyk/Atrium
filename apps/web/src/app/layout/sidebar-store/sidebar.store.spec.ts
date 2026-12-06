import { afterEach, describe, expect, test, vi } from 'vitest'
import { SIDEBAR_STORAGE_KEY } from '../constants'
import { useSidebarStore } from './sidebar.store'

describe('useSidebarStore', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    useSidebarStore.setState({ isCollapsed: false })
  })

  test('starts expanded when nothing is stored', async () => {
    await useSidebarStore.persist.rehydrate()

    expect(useSidebarStore.getState().isCollapsed).toBe(false)
  })

  test('toggle collapses and expands again', () => {
    useSidebarStore.getState().toggle()

    expect(useSidebarStore.getState().isCollapsed).toBe(true)

    useSidebarStore.getState().toggle()

    expect(useSidebarStore.getState().isCollapsed).toBe(false)
  })

  test('toggle persists the state under its key', () => {
    useSidebarStore.getState().toggle()

    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toContain('"isCollapsed":true')
  })

  test('reads a collapsed state stored by an earlier visit', async () => {
    localStorage.setItem(
      SIDEBAR_STORAGE_KEY,
      JSON.stringify({ state: { isCollapsed: true }, version: 0 }),
    )

    await useSidebarStore.persist.rehydrate()

    expect(useSidebarStore.getState().isCollapsed).toBe(true)
  })

  test('ignores a stored value that is not a boolean', async () => {
    localStorage.setItem(
      SIDEBAR_STORAGE_KEY,
      JSON.stringify({ state: { isCollapsed: 'yes' }, version: 0 }),
    )

    await useSidebarStore.persist.rehydrate()

    expect(useSidebarStore.getState().isCollapsed).toBe(false)
  })

  test('ignores corrupt stored JSON', async () => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, '{"state":{"isCollapsed":')

    await expect(useSidebarStore.persist.rehydrate()).resolves.not.toThrow()

    expect(useSidebarStore.getState().isCollapsed).toBe(false)
  })

  test('still toggles when the storage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(() => useSidebarStore.getState().toggle()).not.toThrow()
    expect(useSidebarStore.getState().isCollapsed).toBe(true)
  })
})
