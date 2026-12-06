import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { ROUTES } from '@shared/config'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { ButtonLink } from './button-link'

describe('ButtonLink', () => {
  test('is a link to the route with its search, in the look of a button', async () => {
    await renderWithRouter(
      <ButtonLink
        to={ROUTES.LOGIN}
        search={{ redirect: '/invite/abc' }}
        variant="primary"
      >
        Log in
      </ButtonLink>,
    )

    const link = screen.getByRole('link', { name: 'Log in' })

    expect(link).toHaveAttribute('href', '/login?redirect=%2Finvite%2Fabc')
    expect(link).toHaveAttribute('data-variant', 'primary')
  })
})
