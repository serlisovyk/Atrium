import { screen, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/session'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { AUTH_RESPONSE } from '../../testing'
import { UserLink } from './user-link'

describe('UserLink', () => {
  test('is a link to the account, named after the user', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    await renderWithRouter(<UserLink />)

    const link = await screen.findByRole('link', { name: 'Ada' })

    expect(link).toHaveAttribute('href', '/account')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  test('renders nothing without a session', async () => {
    await renderWithRouter(<UserLink />)

    await waitFor(() => expect(useAuthStore.getState().accessToken).toBeNull())

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
