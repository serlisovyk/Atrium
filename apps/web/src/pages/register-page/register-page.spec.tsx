import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { RegisterPage } from './register-page'

describe('RegisterPage', () => {
  test('shows the registration form and a link to login', async () => {
    await renderWithRouter(<RegisterPage />)

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Реєстрація' }),
    ).toBeVisible()
    expect(screen.getByLabelText("Ім'я")).toBeVisible()
    expect(screen.getByText('Вже є акаунт?')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute(
      'href',
      '/login',
    )
  })

  test('links to the privacy page', async () => {
    await renderWithRouter(<RegisterPage />)

    expect(screen.getByRole('link', { name: 'Конфіденційність' })).toHaveAttribute(
      'href',
      '/privacy',
    )
  })
})
