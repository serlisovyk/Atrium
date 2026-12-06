import { useLocation } from '@tanstack/react-router'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { fillField } from '@shared/testing/fill-field'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ResetPasswordScreen } from './reset-password-screen'

const EXPIRES_AT = '2026-12-07T10:00:00.000Z'

const RESET_PATH = '/api/v1/password-reset/a-token'

function Location() {
  const { href } = useLocation()

  return <p data-testid="location">{href}</p>
}

async function renderScreen() {
  await renderWithRouter(
    <>
      <ResetPasswordScreen
        token="a-token"
        invalidLink={<p>shared invalid page</p>}
      />
      <Location />
    </>,
  )
}

async function fillAndSubmit() {
  await screen.findByLabelText('Новий пароль')

  fillField('Новий пароль', 'new password')
  fillField('Повторіть новий пароль', 'new password')
  fireEvent.click(screen.getByRole('button', { name: 'Зберегти пароль' }))
}

describe('ResetPasswordScreen', () => {
  test('shows the title and a spinner while the link is checked', async () => {
    stubFetchHandler(() => new Promise<Response>(() => undefined))

    await renderScreen()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Новий пароль' }),
    ).toBeVisible()
    expect(
      screen.getByRole('status', { name: 'Перевіряємо посилання' }),
    ).toBeVisible()
    expect(screen.queryByLabelText('Новий пароль')).not.toBeInTheDocument()
  })

  test('shows the form and a link to the login screen for a valid link', async () => {
    stubFetchHandler(() => Response.json({ expiresAt: EXPIRES_AT }))

    await renderScreen()

    expect(await screen.findByLabelText('Новий пароль')).toBeVisible()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute(
      'href',
      '/login',
    )
    expect(screen.queryByText('shared invalid page')).not.toBeInTheDocument()
  })

  test('shows the shared invalid-link page when the check answers 404', async () => {
    stubFetchHandler(() => errorResponse(404, 'NOT_FOUND'))

    await renderScreen()

    expect(await screen.findByText('shared invalid page')).toBeVisible()
    expect(screen.queryByLabelText('Новий пароль')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  test('shows an alert and a retry when the check fails, and the form after it', async () => {
    let answer = () => errorResponse(500, 'INTERNAL')

    const fetchMock = stubFetchHandler(() => answer())

    await renderScreen()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося перевірити посилання',
    )
    expect(countRequests(fetchMock, RESET_PATH)).toBe(1)

    answer = () => Response.json({ expiresAt: EXPIRES_AT })
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByLabelText('Новий пароль')).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('opens the login screen with the reset mark after a reset', async () => {
    stubFetchHandler((request) => {
      if (request.method === 'POST') return new Response(null, { status: 204 })

      return Response.json({ expiresAt: EXPIRES_AT })
    })

    await renderScreen()
    await fillAndSubmit()

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('/login?reset=true')
    })
  })

  test('swaps the form for the invalid-link page when the link was used meanwhile', async () => {
    let isUsed = false

    stubFetchHandler((request) => {
      if (request.method === 'POST') isUsed = true

      if (isUsed) return errorResponse(404, 'NOT_FOUND')

      return Response.json({ expiresAt: EXPIRES_AT })
    })

    await renderScreen()
    await fillAndSubmit()

    expect(await screen.findByText('shared invalid page')).toBeVisible()
    expect(screen.queryByLabelText('Новий пароль')).not.toBeInTheDocument()
    expect(screen.getByTestId('location')).not.toHaveTextContent('/login')
  })
})
