import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { AppHeader } from './app-header'

describe('AppHeader', () => {
  test('holds the menu button, the language menu and the theme menu', () => {
    render(
      <AppHeader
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
  })
})
