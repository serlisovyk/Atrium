import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { AccessibilityButton } from './accessibility-button'

describe('AccessibilityButton', () => {
  test('is a button named Доступність that opens the settings in a dialog', async () => {
    await renderWithRouter(<AccessibilityButton />)

    fireEvent.click(screen.getByRole('button', { name: 'Доступність' }))

    const dialog = await screen.findByRole('dialog', { name: 'Доступність' })

    expect(
      within(dialog).getByRole('radiogroup', { name: 'Розмір тексту' }),
    ).toBeInTheDocument()
    expect(within(dialog).getAllByRole('switch')).toHaveLength(3)
    expect(
      within(dialog).getByRole('button', { name: 'Скинути' }),
    ).toBeInTheDocument()
  })

  test('has a tooltip only where the header asks for it', async () => {
    await renderWithRouter(<AccessibilityButton />)

    expect(screen.queryByRole('tooltip', { hidden: true })).not.toBeInTheDocument()
  })

  test('links to the accessibility section of the help and closes on it', async () => {
    await renderWithRouter(<AccessibilityButton />)

    fireEvent.click(screen.getByRole('button', { name: 'Доступність' }))

    const dialog = await screen.findByRole('dialog', { name: 'Доступність' })

    const link = within(dialog).getByRole('link', { name: 'Інформація' })

    expect(link).toHaveAttribute('href', '/help/accessibility')

    fireEvent.click(link)

    expect(dialog).not.toHaveAttribute('open')
  })

  test('closes with the close button', async () => {
    await renderWithRouter(<AccessibilityButton />)

    fireEvent.click(screen.getByRole('button', { name: 'Доступність' }))

    const dialog = await screen.findByRole('dialog', { name: 'Доступність' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрити' }))

    expect(dialog).not.toHaveAttribute('open')
  })
})
