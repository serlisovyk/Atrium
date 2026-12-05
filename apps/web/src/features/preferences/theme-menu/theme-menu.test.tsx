import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { DEFAULT_THEME } from '../constants'
import { useThemeStore } from '../theme-store'
import { ThemeMenu } from './theme-menu'

function getOption(name: string) {
  return screen.getByRole('menuitemradio', { name, hidden: true })
}

describe('ThemeMenu', () => {
  afterEach(() => {
    localStorage.clear()
    useThemeStore.setState({ theme: DEFAULT_THEME })
    document.documentElement.removeAttribute('data-theme')
  })

  test('checks the current theme', () => {
    render(<ThemeMenu />)

    expect(getOption('Системна')).toBeChecked()
    expect(getOption('Темна')).not.toBeChecked()
  })

  test('choosing Темна sets data-theme dark', () => {
    render(<ThemeMenu />)

    fireEvent.click(getOption('Темна'))

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(getOption('Темна')).toBeChecked()
  })
})
