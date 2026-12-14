import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { stubWorkspacesApi } from '@features/workspaces/testing'
import { SIDEBAR_STORAGE_KEY } from '../../constants'
import { useSidebarStore } from '../../sidebar-store'

const OPEN_ATTRIBUTE = 'data-popover-open'

const WORKSPACE_PATH = '/workspaces/ada-lab'

const COLLAPSE = { name: 'Згорнути панель', hidden: true }
const EXPAND = { name: 'Розгорнути панель', hidden: true }

beforeEach(() => {
  stubWorkspacesApi()
})

afterEach(() => {
  localStorage.clear()
  useSidebarStore.setState({ isCollapsed: false })
})

describe('BaseLayout', () => {
  test('puts a skip link before the sidebar that moves the focus to the main area', async () => {
    const { router } = await renderRoute(WORKSPACE_PATH)

    const skipLink = screen.getByRole('link', { name: 'Перейти до змісту' })
    const firstTabStop = document.querySelector('a[href], button, input')

    expect(firstTabStop).toBe(skipLink)
    expect(screen.getByRole('main')).toHaveAttribute('tabindex', '-1')

    fireEvent.click(skipLink)

    expect(screen.getByRole('main')).toHaveFocus()
    expect(router.state.location.hash).toBe('')
  })

  test('puts the page in a content column inside the main area', async () => {
    await renderRoute(WORKSPACE_PATH)

    const column = screen.getByRole('main').firstElementChild

    expect(column).toContainElement(
      screen.getByRole('heading', { level: 1, name: 'Огляд' }),
    )
  })

  test('opens and closes the sidebar from the menu button', async () => {
    await renderRoute(WORKSPACE_PATH)

    const navigation = screen.getByRole('navigation', { hidden: true })
    const menuButton = screen.getByRole('button', { name: 'Меню' })

    fireEvent.click(menuButton)

    expect(navigation).toHaveAttribute(OPEN_ATTRIBUTE)
    expect(menuButton).toHaveAttribute('aria-expanded', 'true')

    fireEvent.click(menuButton)

    expect(navigation).not.toHaveAttribute(OPEN_ATTRIBUTE)
    expect(menuButton).toHaveAttribute('aria-expanded', 'false')
  })

  test('moves focus to the first sidebar link when the sidebar opens', async () => {
    await renderRoute(WORKSPACE_PATH)

    fireEvent.click(screen.getByRole('button', { name: 'Меню' }))

    expect(screen.getByRole('link', { name: 'Огляд', hidden: true })).toHaveFocus()
  })

  test('closes the sidebar when the viewport becomes wide', async () => {
    const { emitChange } = stubMatchMedia()

    await renderRoute(WORKSPACE_PATH)

    const navigation = screen.getByRole('navigation', { hidden: true })

    fireEvent.click(screen.getByRole('button', { name: 'Меню' }))

    act(() => emitChange(true))

    expect(navigation).not.toHaveAttribute(OPEN_ATTRIBUTE)
  })

  test('keeps the sidebar open when the viewport becomes narrow', async () => {
    const { emitChange } = stubMatchMedia()

    await renderRoute(WORKSPACE_PATH)

    const navigation = screen.getByRole('navigation', { hidden: true })

    fireEvent.click(screen.getByRole('button', { name: 'Меню' }))

    act(() => emitChange(false))

    expect(navigation).toHaveAttribute(OPEN_ATTRIBUTE)
  })

  test('stops listening to the viewport after unmount', async () => {
    const { getListenerCount } = stubMatchMedia()

    const { unmount } = await renderRoute(WORKSPACE_PATH)

    expect(getListenerCount()).toBeGreaterThan(0)

    unmount()

    expect(getListenerCount()).toBe(0)
  })

  test('ignores the toggle of a tooltip inside the collapsed sidebar', async () => {
    stubMatchMedia(true)
    useSidebarStore.setState({ isCollapsed: true })

    await renderRoute(WORKSPACE_PATH)

    const members = screen.getByRole('link', { name: 'Учасники', hidden: true })

    members.focus()
    fireEvent.focus(members)

    expect(
      screen.getByText('Учасники', { selector: '[role="tooltip"]' }),
    ).toHaveAttribute(OPEN_ATTRIBUTE)
    expect(screen.getByRole('button', { name: 'Меню' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(
      screen.getByRole('link', { name: 'Огляд', hidden: true }),
    ).not.toHaveFocus()
  })

  test('has no sidebar and no menu button outside a workspace', async () => {
    await renderRoute('/nope')

    expect(screen.queryByRole('navigation', { hidden: true })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Меню' })).toBeNull()
  })

  describe('collapsing', () => {
    const CTRL_B = { code: 'KeyB', ctrlKey: true }

    test('collapses with Ctrl+B and expands with it again', async () => {
      stubMatchMedia(true)

      await renderRoute(WORKSPACE_PATH)

      fireEvent.keyDown(document.body, CTRL_B)

      expect(screen.getByRole('button', EXPAND)).toBeInTheDocument()

      fireEvent.keyDown(document.body, CTRL_B)

      expect(screen.getByRole('button', COLLAPSE)).toBeInTheDocument()
    })

    test('collapses with Cmd+B', async () => {
      stubMatchMedia(true)

      await renderRoute(WORKSPACE_PATH)

      fireEvent.keyDown(document.body, { code: 'KeyB', metaKey: true })

      expect(screen.getByRole('button', EXPAND)).toBeInTheDocument()
    })

    test('ignores B without Ctrl or Cmd', async () => {
      stubMatchMedia(true)

      await renderRoute(WORKSPACE_PATH)

      fireEvent.keyDown(document.body, { code: 'KeyB' })

      expect(screen.getByRole('button', COLLAPSE)).toBeInTheDocument()
    })

    test('ignores Ctrl+B while the focus is in an input', async () => {
      stubMatchMedia(true)

      await renderRoute(WORKSPACE_PATH)

      const input = document.createElement('input')

      document.body.append(input)

      fireEvent.keyDown(input, CTRL_B)

      input.remove()

      expect(screen.getByRole('button', COLLAPSE)).toBeInTheDocument()
    })

    test('ignores Ctrl+B below the desktop width', async () => {
      await renderRoute(WORKSPACE_PATH)

      fireEvent.keyDown(document.body, CTRL_B)

      expect(useSidebarStore.getState().isCollapsed).toBe(false)
    })

    test('stops answering Ctrl+B when the viewport becomes narrow', async () => {
      const { emitChange } = stubMatchMedia(true)

      await renderRoute(WORKSPACE_PATH)

      act(() => emitChange(false))

      fireEvent.keyDown(document.body, CTRL_B)

      expect(useSidebarStore.getState().isCollapsed).toBe(false)
    })

    test('opens collapsed when it was left collapsed', async () => {
      stubMatchMedia(true)
      localStorage.setItem(
        SIDEBAR_STORAGE_KEY,
        JSON.stringify({ state: { isCollapsed: true }, version: 0 }),
      )
      await useSidebarStore.persist.rehydrate()

      await renderRoute(WORKSPACE_PATH)

      expect(screen.getByRole('button', EXPAND)).toBeInTheDocument()
    })

    test('remembers the state for the next visit', async () => {
      stubMatchMedia(true)

      await renderRoute(WORKSPACE_PATH)

      fireEvent.click(screen.getByRole('button', COLLAPSE))

      expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toContain(
        '"isCollapsed":true',
      )
    })
  })
})
