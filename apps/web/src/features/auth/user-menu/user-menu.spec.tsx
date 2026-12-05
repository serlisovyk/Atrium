import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/api'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { countRequests } from '@shared/testing/count-requests'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { UserMenu } from './user-menu'

const LOGOUT_PATH = '/api/v1/auth/logout'

function stubSession() {
  return stubFetchHandler((request) => {
    const isLogout = new URL(request.url).pathname === LOGOUT_PATH

    if (isLogout) return new Response(null, { status: 204 })

    return Response.json(AUTH_RESPONSE)
  })
}

describe('UserMenu', () => {
  test('is named after the user and holds a log out item', async () => {
    stubSession()

    await renderWithRouter(<UserMenu />)

    const button = await screen.findByRole('button', { name: 'Ada' })

    expect(button).toHaveAttribute('aria-haspopup', 'menu')
    expect(
      screen.getByRole('menuitem', { name: 'Вийти', hidden: true }),
    ).toBeInTheDocument()
  })

  test('holds an Account item', async () => {
    stubSession()

    await renderWithRouter(<UserMenu />)

    await screen.findByRole('button', { name: 'Ada' })

    expect(
      screen.getByRole('menuitem', { name: 'Акаунт', hidden: true }),
    ).toBeInTheDocument()
  })

  test('says Log out in English when the account language is English', async () => {
    stubFetchHandler(() =>
      Response.json({
        ...AUTH_RESPONSE,
        user: { ...AUTH_RESPONSE.user, language: 'en' },
      }),
    )

    await renderWithRouter(<UserMenu />)

    await screen.findByRole('button', { name: 'Ada' })

    expect(
      screen.getByRole('menuitem', { name: 'Log out', hidden: true }),
    ).toBeInTheDocument()
  })

  test('renders nothing without a session', async () => {
    await renderWithRouter(<UserMenu />)

    await waitFor(() => {
      expect(useAuthStore.getState().accessToken).toBeNull()
    })

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  test('calls the API and ends the session on log out', async () => {
    const fetchMock = stubSession()

    await renderWithRouter(<UserMenu />)

    await screen.findByRole('button', { name: 'Ada' })

    fireEvent.click(screen.getByRole('menuitem', { name: 'Вийти', hidden: true }))

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Ada' })).not.toBeInTheDocument()
    })

    expect(countRequests(fetchMock, LOGOUT_PATH)).toBe(1)
    expect(useAuthStore.getState().accessToken).toBeNull()
  })
})
