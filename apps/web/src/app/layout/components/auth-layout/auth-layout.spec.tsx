import { screen } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { useToastStore } from '@shared/toast'

afterEach(() => {
  useToastStore.getState().close()
})

describe('AuthLayout', () => {
  test('shows a toast: the session that ended is told on the login screen', async () => {
    useToastStore.getState().show('Сеанс завершено')

    await renderRoute('/login', { isSignedIn: false })

    expect(screen.getByRole('status')).toHaveTextContent('Сеанс завершено')
  })

  test('holds the language and the theme menus above the page, outside the shell', async () => {
    await renderRoute('/login', { isSignedIn: false })

    expect(screen.getByRole('button', { name: 'Мова' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Тема' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { hidden: true }),
    ).not.toBeInTheDocument()
  })
})
