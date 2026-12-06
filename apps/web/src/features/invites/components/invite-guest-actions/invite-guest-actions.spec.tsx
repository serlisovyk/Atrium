import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { InviteGuestActions } from './invite-guest-actions'

describe('InviteGuestActions', () => {
  test('links to register and login and brings the guest back to the invite', async () => {
    await renderWithRouter(<InviteGuestActions />, '/invite/abc')

    expect(screen.getByRole('link', { name: 'Зареєструватися' })).toHaveAttribute(
      'href',
      '/register?redirect=%2Finvite%2Fabc',
    )
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute(
      'href',
      '/login?redirect=%2Finvite%2Fabc',
    )
  })

  test('shows the register link as the primary action', async () => {
    await renderWithRouter(<InviteGuestActions />, '/invite/abc')

    expect(screen.getByRole('link', { name: 'Зареєструватися' })).toHaveAttribute(
      'data-variant',
      'primary',
    )
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute(
      'data-variant',
      'secondary',
    )
  })
})
