import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Header } from './header'

describe('Header', () => {
  test('holds the menu button, the language menu and the theme menu', () => {
    render(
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
  })
})
