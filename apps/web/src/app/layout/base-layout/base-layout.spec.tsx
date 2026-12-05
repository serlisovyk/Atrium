import { act, fireEvent, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { stubWorkspacesApi } from '@shared/testing/stub-workspaces-api'

const OPEN_ATTRIBUTE = 'data-popover-open'

const WORKSPACE_PATH = '/w/ada-lab'

beforeEach(() => {
  stubWorkspacesApi()
})

describe('BaseLayout', () => {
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

    act(() => {
      emitChange(true)
    })

    expect(navigation).not.toHaveAttribute(OPEN_ATTRIBUTE)
  })

  test('keeps the sidebar open when the viewport becomes narrow', async () => {
    const { emitChange } = stubMatchMedia()

    await renderRoute(WORKSPACE_PATH)

    const navigation = screen.getByRole('navigation', { hidden: true })

    fireEvent.click(screen.getByRole('button', { name: 'Меню' }))

    act(() => {
      emitChange(false)
    })

    expect(navigation).toHaveAttribute(OPEN_ATTRIBUTE)
  })

  test('stops listening to the viewport after unmount', async () => {
    const { getListenerCount } = stubMatchMedia()

    const { unmount } = await renderRoute(WORKSPACE_PATH)

    expect(getListenerCount()).toBe(1)

    unmount()

    expect(getListenerCount()).toBe(0)
  })

  test('has no sidebar and no menu button outside a workspace', async () => {
    await renderRoute('/nope')

    expect(screen.queryByRole('navigation', { hidden: true })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Меню' })).toBeNull()
  })
})
