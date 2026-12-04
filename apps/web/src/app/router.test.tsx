import { screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'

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
})
