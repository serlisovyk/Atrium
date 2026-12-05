import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { SESSION_QUERY_KEY } from '@shared/api'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { fillField } from '@shared/testing/fill-field'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ProfileForm } from './profile-form'

const ACCOUNT_PATH = '/api/v1/account'

function renderProfileForm() {
  const queryClient = new QueryClient()

  queryClient.setQueryData(SESSION_QUERY_KEY, AUTH_RESPONSE.user)

  render(
    <QueryClientProvider client={queryClient}>
      <ProfileForm name="Ada" />
    </QueryClientProvider>,
  )

  return queryClient
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Зберегти' }))
}

describe('ProfileForm', () => {
  test('holds the current name in a labelled field', () => {
    renderProfileForm()

    expect(screen.getByLabelText("Ім'я")).toHaveValue('Ada')
    expect(screen.getByLabelText("Ім'я")).toHaveAttribute('autocomplete', 'name')
  })

  test('saves only the trimmed name and shows it in the session', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ user: { ...AUTH_RESPONSE.user, name: 'Ada Lovelace' } }),
    )

    const queryClient = renderProfileForm()

    fillField("Ім'я", '  Ada Lovelace ')
    submit()

    await waitFor(() => {
      expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1)
    })

    const request = fetchMock.mock.calls[0]?.[0]

    expect(request?.method).toBe('PATCH')
    expect(await request?.json()).toEqual({ name: 'Ada Lovelace' })
    await waitFor(() => {
      expect(queryClient.getQueryData(SESSION_QUERY_KEY)).toEqual({
        ...AUTH_RESPONSE.user,
        name: 'Ada Lovelace',
      })
    })
  })

  test('stops a blank name at the field and sends nothing', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({}))

    renderProfileForm()

    fillField("Ім'я", '   ')
    submit()

    await waitFor(() => {
      expect(screen.getByLabelText("Ім'я")).toBeInvalid()
    })

    expect(screen.getByLabelText("Ім'я")).toHaveAccessibleDescription(
      "Обов'язкове поле",
    )
    expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(0)
  })

  test('shows the error of the server at the name field', async () => {
    stubFetchHandler(() =>
      errorResponse(400, 'VALIDATION_FAILED', { name: 'TOO_LONG' }),
    )

    renderProfileForm()

    fillField("Ім'я", 'Grace')
    submit()

    await waitFor(() => {
      expect(screen.getByLabelText("Ім'я")).toBeInvalid()
    })

    expect(screen.getByLabelText("Ім'я")).toHaveAccessibleDescription(
      'Занадто довге значення',
    )
    expect(screen.getAllByRole('alert')).toHaveLength(1)
  })
})
