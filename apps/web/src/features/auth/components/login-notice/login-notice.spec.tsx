import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { LoginNotice } from './login-notice'

describe('LoginNotice', () => {
  test('says the password is changed after a reset', async () => {
    await renderWithRouter(<LoginNotice />, '/?reset=true')

    expect(screen.getByRole('status')).toHaveTextContent(
      'Пароль змінено. Увійдіть з новим паролем.',
    )
  })

  test('says nothing without the reset mark', async () => {
    await renderWithRouter(<LoginNotice />)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
