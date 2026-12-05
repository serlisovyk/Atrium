import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { fillField } from '@shared/testing/fill-field'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { PasswordForm } from './password-form'

const PASSWORD_PATH = '/api/v1/account/password'

function renderPasswordForm() {
  const onChanged = vi.fn()

  render(
    <QueryClientProvider client={new QueryClient()}>
      <PasswordForm onChanged={onChanged} />
    </QueryClientProvider>,
  )

  return onChanged
}

function fillPasswords(current: string, next: string, repeat = next) {
  fillField('Поточний пароль', current)
  fillField('Новий пароль', next)
  fillField('Повторіть новий пароль', repeat)
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Змінити пароль' }))
}

describe('PasswordForm', () => {
  test('holds three labelled password fields with autofill hints', () => {
    renderPasswordForm()

    expect(screen.getByLabelText('Поточний пароль')).toHaveAttribute(
      'autocomplete',
      'current-password',
    )
    expect(screen.getByLabelText('Новий пароль')).toHaveAttribute(
      'autocomplete',
      'new-password',
    )
    expect(screen.getByLabelText('Повторіть новий пароль')).toHaveAttribute(
      'autocomplete',
      'new-password',
    )
  })

  test('sends only the current and the new password, then reports it', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    const onChanged = renderPasswordForm()

    fillPasswords('old password', 'new password')
    submit()

    await waitFor(() => {
      expect(onChanged).toHaveBeenCalledTimes(1)
    })

    const request = fetchMock.mock.calls[0]?.[0]

    expect(request?.method).toBe('POST')
    expect(await request?.json()).toEqual({
      currentPassword: 'old password',
      newPassword: 'new password',
    })
  })

  test('stops blank fields at the fields and sends nothing', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    renderPasswordForm()

    submit()

    await waitFor(() => {
      expect(screen.getByLabelText('Поточний пароль')).toBeInvalid()
    })

    expect(screen.getByLabelText('Поточний пароль')).toHaveAccessibleDescription(
      "Обов'язкове поле",
    )
    expect(screen.getByLabelText('Новий пароль')).toBeInvalid()
    expect(screen.getByLabelText('Повторіть новий пароль')).toBeInvalid()
    expect(countRequests(fetchMock, PASSWORD_PATH)).toBe(0)
  })

  test('stops a short new password at its field', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    renderPasswordForm()

    fillPasswords('old password', 'short')
    submit()

    await waitFor(() => {
      expect(screen.getByLabelText('Новий пароль')).toBeInvalid()
    })

    expect(screen.getByLabelText('Новий пароль')).toHaveAccessibleDescription(
      'Занадто коротке значення',
    )
    expect(countRequests(fetchMock, PASSWORD_PATH)).toBe(0)
  })

  test('stops a repeat that differs at the repeat field', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    renderPasswordForm()

    fillPasswords('old password', 'new password', 'other password')
    submit()

    await waitFor(() => {
      expect(screen.getByLabelText('Повторіть новий пароль')).toBeInvalid()
    })

    expect(
      screen.getByLabelText('Повторіть новий пароль'),
    ).toHaveAccessibleDescription('Паролі не збігаються')
    expect(screen.getByLabelText('Новий пароль')).toBeValid()
    expect(countRequests(fetchMock, PASSWORD_PATH)).toBe(0)
  })

  test('shows a wrong current password at the current password field', async () => {
    stubFetchHandler(() =>
      errorResponse(400, 'BAD_REQUEST', { currentPassword: 'WRONG_PASSWORD' }),
    )

    const onChanged = renderPasswordForm()

    fillPasswords('wrong password', 'new password')
    submit()

    await waitFor(() => {
      expect(screen.getByLabelText('Поточний пароль')).toBeInvalid()
    })

    expect(screen.getByLabelText('Поточний пароль')).toHaveAccessibleDescription(
      'Поточний пароль невірний',
    )
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(onChanged).not.toHaveBeenCalled()
  })

  test('shows a form error when the attempts run out', async () => {
    stubFetchHandler(() => errorResponse(429, 'TOO_MANY_REQUESTS'))

    renderPasswordForm()

    fillPasswords('old password', 'new password')
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Забагато спроб. Спробуйте пізніше',
    )
  })
})
