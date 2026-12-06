import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { InvalidLinkPage } from './invalid-link-page'

describe('InvalidLinkPage', () => {
  test('says the link is not valid and leads to the login screen', async () => {
    await renderWithRouter(<InvalidLinkPage hasLoginLink />)

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Посилання недійсне' }),
    ).toBeVisible()
    expect(
      screen.getByText(
        'Воно прострочене, вже використане або містить помилку. Попросіть нове.',
      ),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute(
      'href',
      '/login',
    )
  })

  test('has no login link unless asked for one', async () => {
    await renderWithRouter(<InvalidLinkPage />)

    expect(screen.queryByRole('link', { name: 'Увійти' })).not.toBeInTheDocument()
  })
})
