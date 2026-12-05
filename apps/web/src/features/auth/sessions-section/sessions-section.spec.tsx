import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/api'
import { countRequests } from '@shared/testing/count-requests'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { SessionsSection } from './sessions-section'

const LOGOUT_ALL_PATH = '/api/v1/account/logout-all'

function openDialog() {
  fireEvent.click(screen.getByRole('button', { name: 'Вийти на всіх пристроях' }))
}

describe('SessionsSection', () => {
  test('holds the button under its heading, with the dialog closed', async () => {
    await renderWithRouter(<SessionsSection />)

    expect(screen.getByRole('heading', { level: 2, name: 'Сеанси' })).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'Вийти на всіх пристроях' }),
    ).toBeVisible()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  test('asks for a confirmation and sends nothing on cancel', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await renderWithRouter(<SessionsSection />)

    openDialog()

    expect(
      screen.getByRole('dialog', { name: 'Вийти на всіх пристроях?' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Скасувати' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(countRequests(fetchMock, LOGOUT_ALL_PATH)).toBe(0)
  })

  test('calls the API on confirm and ends the session', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    useAuthStore.getState().setAccessToken('fresh-token')

    await renderWithRouter(<SessionsSection />)

    openDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Вийти' }))

    await waitFor(() => {
      expect(useAuthStore.getState().accessToken).toBeNull()
    })

    expect(countRequests(fetchMock, LOGOUT_ALL_PATH)).toBe(1)
  })

  test('keeps the dialog and the session and shows an alert when it fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    useAuthStore.getState().setAccessToken('fresh-token')

    await renderWithRouter(<SessionsSection />)

    openDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Вийти' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
    expect(screen.getByRole('button', { name: 'Вийти' })).toBeEnabled()
  })
})
