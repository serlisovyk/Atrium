import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { countRequests } from '@shared/testing/count-requests'
import { renderWithProviders } from '@shared/testing/render-with-providers'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ProfileSection } from './profile-section'

const ACCOUNT_PATH = '/api/v1/account'

describe('ProfileSection', () => {
  test('shows a spinner while the account loads', () => {
    stubFetchHandler(() => new Promise<Response>(() => undefined))

    renderWithProviders(<ProfileSection />)

    expect(screen.getByRole('heading', { level: 2, name: 'Профіль' })).toBeVisible()
    expect(screen.getByRole('status', { name: 'Завантаження' })).toBeVisible()
  })

  test('shows the avatar, the email and the name form', async () => {
    stubFetchHandler(() => Response.json({ user: AUTH_RESPONSE.user }))

    renderWithProviders(<ProfileSection />)

    expect(await screen.findByLabelText("Ім'я")).toHaveValue('Ada')
    expect(screen.getByRole('img', { name: 'Ada' })).toHaveTextContent('A')
    expect(screen.getByText('ada@example.com')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Зберегти' })).toBeVisible()
  })

  test('shows an error with a retry that loads the account again', async () => {
    let isFailing = true

    const fetchMock = stubFetchHandler(() =>
      isFailing
        ? Response.json({}, { status: 500 })
        : Response.json({ user: AUTH_RESPONSE.user }),
    )

    renderWithProviders(<ProfileSection />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося завантажити профіль',
    )

    isFailing = false
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByLabelText("Ім'я")).toHaveValue('Ada')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(2)
  })
})
