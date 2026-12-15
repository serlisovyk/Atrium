import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { LoginPage } from './login-page'

describe('LoginPage', () => {
  test('shows the login form and a link to registration', async () => {
    await renderWithRouter(<LoginPage />)

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Вхід' })).toBeVisible()
    expect(screen.getByLabelText('Електронна пошта')).toBeVisible()
    expect(screen.getByText('Ще немає акаунта?')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Зареєструватися' })).toHaveAttribute(
      'href',
      '/register',
    )
  })

  test('links to the help, open without a session', async () => {
    await renderWithRouter(<LoginPage />)

    expect(screen.getByRole('link', { name: 'Довідка' })).toHaveAttribute(
      'href',
      '/help',
    )
  })

  test('links to the privacy page under the registration link', async () => {
    await renderWithRouter(<LoginPage />)

    expect(screen.getByRole('link', { name: 'Конфіденційність' })).toHaveAttribute(
      'href',
      '/privacy',
    )
  })

  test('shows the message of a finished reset above the form', async () => {
    await renderWithRouter(<LoginPage />, '/?reset=true')

    expect(screen.getByRole('status')).toHaveTextContent(
      'Пароль змінено. Увійдіть з новим паролем.',
    )
  })
})
