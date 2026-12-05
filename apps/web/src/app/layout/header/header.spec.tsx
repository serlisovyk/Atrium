import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { Header } from './header'

describe('Header', () => {
  test('holds the menu button, the language, theme and user menus', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    await renderWithRouter(
      <Header
        sidebarId="sidebar"
        isSidebarOpen={false}
        onMenuClick={() => undefined}
      />,
    )

    expect(screen.getByRole('button', { name: 'Меню' })).toHaveAttribute(
      'aria-controls',
      'sidebar',
    )
    expect(screen.getByRole('button', { name: 'Мова' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Тема' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Ada' })).toBeInTheDocument()
  })
})
