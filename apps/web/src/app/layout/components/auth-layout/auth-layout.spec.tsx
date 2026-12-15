import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { useToastStore } from '@shared/toast'
import { useAccessibilityStore } from '@features/preferences'

afterEach(() => {
  useToastStore.getState().close()
  useAccessibilityStore.getState().resetAccessibility()
  localStorage.clear()
})

describe('AuthLayout', () => {
  test('shows a toast: the session that ended is told on the login screen', async () => {
    useToastStore.getState().show('Сеанс завершено')

    await renderRoute('/login', { isSignedIn: false })

    expect(screen.getByRole('status')).toHaveTextContent('Сеанс завершено')
  })

  test('holds the language, the theme and the accessibility controls above the page, outside the shell', async () => {
    await renderRoute('/login', { isSignedIn: false })

    expect(screen.getByRole('button', { name: 'Мова' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Тема' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Доступність' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { hidden: true }),
    ).not.toBeInTheDocument()
  })

  test('opens the accessibility settings from the login screen', async () => {
    await renderRoute('/login', { isSignedIn: false })

    fireEvent.click(screen.getByRole('button', { name: 'Доступність' }))

    const dialog = await screen.findByRole('dialog', { name: 'Доступність' })

    fireEvent.click(within(dialog).getByRole('switch', { name: 'Високий контраст' }))

    expect(document.documentElement).toHaveAttribute('data-contrast', 'more')
  })

  test('puts a skip link before the menus that moves the focus to the main area', async () => {
    await renderRoute('/login', { isSignedIn: false })

    const skipLink = screen.getByRole('link', { name: 'Перейти до змісту' })

    expect(document.querySelector('a[href], button')).toBe(skipLink)

    fireEvent.click(skipLink)

    expect(screen.getByRole('main')).toHaveFocus()
  })
})
