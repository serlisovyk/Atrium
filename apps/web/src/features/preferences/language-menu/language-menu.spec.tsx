import { fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { LANGUAGE_STORAGE_KEY } from '@shared/i18n'
import { renderWithProviders } from '@shared/testing/render-with-providers'
import { LanguageMenu } from './language-menu'

describe('LanguageMenu', () => {
  afterEach(() => {
    localStorage.clear()
  })

  test('choosing English switches the interface and the lang attribute', async () => {
    renderWithProviders(<LanguageMenu />)

    fireEvent.click(
      screen.getByRole('menuitemradio', { name: 'English', hidden: true }),
    )

    expect(
      await screen.findByRole('button', { name: 'Language' }),
    ).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
  })
})
