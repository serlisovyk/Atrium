import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { errorResponse } from '@shared/testing/error-response'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ResetPasswordPage } from './reset-password-page'

describe('ResetPasswordPage', () => {
  test('shows the form for a valid link', async () => {
    stubFetchHandler(() => Response.json({ expiresAt: '2026-12-07T10:00:00.000Z' }))

    await renderWithRouter(<ResetPasswordPage token="a-token" />)

    expect(await screen.findByLabelText('Новий пароль')).toBeVisible()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Новий пароль' }),
    ).toBeVisible()
  })

  test('shows the shared invalid-link page for a link that cannot be used', async () => {
    stubFetchHandler(() => errorResponse(404, 'NOT_FOUND'))

    await renderWithRouter(<ResetPasswordPage token="a-token" />)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Посилання недійсне' }),
    ).toBeVisible()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.queryByLabelText('Новий пароль')).not.toBeInTheDocument()
  })
})
