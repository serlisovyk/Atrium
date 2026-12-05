import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithProviders } from '@shared/testing/render-with-providers'
import { PreferencesSection } from './preferences-section'

describe('PreferencesSection', () => {
  test('holds the language and theme menus under its heading', () => {
    renderWithProviders(<PreferencesSection />)

    expect(
      screen.getByRole('heading', { level: 2, name: 'Мова й тема' }),
    ).toBeVisible()
    expect(
      screen.getByText('Вибір зберігається в акаунті й діє на всіх пристроях.'),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Мова' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Тема' })).toBeInTheDocument()
  })
})
