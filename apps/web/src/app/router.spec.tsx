import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/api'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { fillField } from '@shared/testing/fill-field'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { renderRoute } from './testing/render-route'

afterEach(() => {
  useAuthStore.getState().clear()
})

function stubSuccessfulAuth() {
  stubFetchHandler((request) => {
    const isAuthRequest =
      request.url.endsWith('/login') || request.url.endsWith('/register')

    return isAuthRequest
      ? Response.json(AUTH_RESPONSE)
      : Response.json({}, { status: 401 })
  })
}

describe('router', () => {
  test('shows the overview inside the shell', async () => {
    await renderRoute('/')

    const navigation = screen.getByRole('navigation', { hidden: true })

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Огляд' })).toBeVisible()
    expect(
      within(navigation).getByRole('link', { name: 'Огляд', hidden: true }),
    ).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('banner')).toBeVisible()
    expect(
      screen.getByRole('heading', { level: 2, name: "Тут з'явиться ваш простір" }),
    ).toBeVisible()
  })

  test('shows the not-found page with a link home inside the shell', async () => {
    await renderRoute('/nope')

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Сторінку не знайдено' }),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'На головну' })).toHaveAttribute(
      'href',
      '/',
    )
    expect(screen.getByRole('banner')).toBeVisible()
    expect(screen.getByRole('navigation', { hidden: true })).toBeInTheDocument()
  })

  test('shows the login screen outside the shell with a link to registration', async () => {
    await renderRoute('/login')

    expect(screen.getByRole('heading', { level: 1, name: 'Вхід' })).toBeVisible()
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Зареєструватися' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Реєстрація' }),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute(
      'href',
      '/login',
    )
  })

  test('opens the overview after a login', async () => {
    stubSuccessfulAuth()

    await renderRoute('/login')

    fillField('Електронна пошта', 'ada@example.com')
    fillField('Пароль', 'correct horse')
    fireEvent.click(screen.getByRole('button', { name: 'Увійти' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
    ).toBeVisible()
    expect(screen.getByRole('banner')).toBeVisible()
  })

  test('opens the overview after a registration', async () => {
    stubSuccessfulAuth()

    await renderRoute('/register')

    fillField("Ім'я", 'Ada')
    fillField('Електронна пошта', 'ada@example.com')
    fillField('Пароль', 'correct horse')
    fireEvent.click(screen.getByRole('button', { name: 'Зареєструватися' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
    ).toBeVisible()
  })
})
