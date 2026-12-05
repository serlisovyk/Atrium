import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { NotFoundPage } from './not-found-page'

describe('NotFoundPage', () => {
  test('shows the title and a link home', async () => {
    await renderWithRouter(<NotFoundPage />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Сторінку не знайдено' }),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'На головну' })).toHaveAttribute(
      'href',
      '/',
    )
  })
})
