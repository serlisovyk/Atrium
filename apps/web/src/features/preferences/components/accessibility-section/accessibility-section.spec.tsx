import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithProviders } from '@shared/testing/render-with-providers'
import { AccessibilitySection } from './accessibility-section'

describe('AccessibilitySection', () => {
  test('holds the settings under its heading', () => {
    renderWithProviders(<AccessibilitySection />)

    expect(
      screen.getByRole('heading', { level: 2, name: 'Доступність' }),
    ).toBeVisible()
    expect(screen.getByRole('radiogroup', { name: 'Розмір тексту' })).toBeVisible()
    expect(screen.getAllByRole('switch')).toHaveLength(3)
  })
})
