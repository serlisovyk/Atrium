import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { API_QUERY_KEYS } from '@shared/config'
import { useAuthStore } from '@shared/session'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { fillField } from '@shared/testing/fill-field'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { PasswordSection } from './password-section'

describe('PasswordSection', () => {
  test('holds the form under its heading with no message yet', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <PasswordSection />
      </QueryClientProvider>,
    )

    expect(screen.getByRole('heading', { level: 2, name: 'Пароль' })).toBeVisible()
    expect(screen.getByLabelText('Новий пароль')).toBeVisible()
    expect(screen.queryByText(/Пароль змінено/)).not.toBeInTheDocument()
  })

  test('clears the form and confirms, keeping the session of this device', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))
    useAuthStore.getState().setAccessToken('fresh-token')

    const queryClient = new QueryClient()

    queryClient.setQueryData(API_QUERY_KEYS.SESSION, AUTH_RESPONSE.user)

    render(
      <QueryClientProvider client={queryClient}>
        <PasswordSection />
      </QueryClientProvider>,
    )

    fillField('Поточний пароль', 'old password')
    fillField('Новий пароль', 'new password')
    fillField('Повторіть новий пароль', 'new password')
    fireEvent.click(screen.getByRole('button', { name: 'Змінити пароль' }))

    expect(
      await screen.findByText('Пароль змінено. На інших пристроях вас вилогінено.'),
    ).toBeVisible()
    await waitFor(() => {
      expect(screen.getByLabelText('Поточний пароль')).toHaveValue('')
    })
    expect(screen.getByLabelText('Новий пароль')).toHaveValue('')
    expect(screen.getByLabelText('Повторіть новий пароль')).toHaveValue('')
    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
    expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toEqual(
      AUTH_RESPONSE.user,
    )
  })
})
