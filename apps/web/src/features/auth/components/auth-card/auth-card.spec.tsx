import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { AuthCard } from './auth-card'

describe('AuthCard', () => {
  test('holds the app name, the only h1, the content and a link to the other screen', async () => {
    await renderWithRouter(
      <AuthCard
        title="Вхід"
        footerText="Ще немає акаунта?"
        footerLinkLabel="Зареєструватися"
        footerLinkTo="/register"
      >
        <p>content</p>
      </AuthCard>,
    )

    expect(screen.getByText('Atrium')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Вхід' })).toBeVisible()
    expect(screen.getByText('content')).toBeInTheDocument()
    expect(screen.getByText('Ще немає акаунта?')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Зареєструватися' })).toHaveAttribute(
      'href',
      '/register',
    )
  })

  test('has no footer when no link is given', async () => {
    await renderWithRouter(
      <AuthCard title="Запрошення">
        <p>content</p>
      </AuthCard>,
    )

    expect(screen.getByText('content')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
