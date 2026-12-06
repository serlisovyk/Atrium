import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'

describe('AuthLayout', () => {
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
