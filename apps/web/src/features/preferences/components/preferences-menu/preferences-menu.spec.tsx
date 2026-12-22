import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { DEFAULT_THEME } from '../../constants'
import { useThemeStore } from '../../theme-store'
import { PreferencesMenu } from './preferences-menu'

const MENU_NAME = 'Мова та вигляд'

function getOption(group: string, name: string) {
  return within(screen.getByRole('group', { name: group, hidden: true })).getByRole(
    'menuitemradio',
    { name, hidden: true },
  )
}

describe('PreferencesMenu', () => {
  afterEach(() => {
    localStorage.clear()
    useThemeStore.setState({ theme: DEFAULT_THEME })
    document.documentElement.removeAttribute('data-theme')
  })

  test('is one button with a menu of the languages, the themes and the accessibility item', async () => {
    await renderWithRouter(<PreferencesMenu />)

    const button = screen.getByRole('button', { name: MENU_NAME })

    expect(button).toHaveAttribute('aria-haspopup', 'menu')
    expect(getOption('Мова', 'Українська')).toBeChecked()
    expect(getOption('Мова', 'English')).not.toBeChecked()
    expect(getOption('Тема', 'Системна')).toBeChecked()
    expect(getOption('Тема', 'Темна')).not.toBeChecked()
    expect(
      screen.getByRole('menuitem', { name: 'Доступність', hidden: true }),
    ).toBeInTheDocument()
  })

  test('chooses a theme and a language', async () => {
    await renderWithRouter(<PreferencesMenu />)

    fireEvent.click(getOption('Тема', 'Темна'))

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(getOption('Тема', 'Темна')).toBeChecked()

    fireEvent.click(getOption('Мова', 'English'))

    expect(
      await screen.findByRole('button', { name: 'Language and appearance' }),
    ).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
  })

  test('opens the accessibility dialog from the menu and closes it', async () => {
    await renderWithRouter(<PreferencesMenu />)

    fireEvent.click(screen.getByRole('button', { name: MENU_NAME }))
    fireEvent.click(
      screen.getByRole('menuitem', { name: 'Доступність', hidden: true }),
    )

    const dialog = await screen.findByRole('dialog', { name: 'Доступність' })

    expect(
      within(dialog).getByRole('radiogroup', { name: 'Розмір тексту' }),
    ).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрити' }))

    expect(dialog).not.toHaveAttribute('open')
    expect(screen.getByRole('button', { name: MENU_NAME })).toHaveFocus()
  })
})
