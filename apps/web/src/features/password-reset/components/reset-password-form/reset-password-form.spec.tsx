import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { fillField } from '@shared/testing/fill-field'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ResetPasswordForm } from './reset-password-form'

const SUBMIT_NAME = /Зберегти пароль/

const RESET_PATH = '/api/v1/password-reset/a-token'

async function renderForm() {
  await renderWithRouter(<ResetPasswordForm token="a-token" />)
}

function fillPasswords(password: string, repeat = password) {
  fillField('Новий пароль', password)
  fillField('Повторіть новий пароль', repeat)
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Зберегти пароль' }))
}

describe('ResetPasswordForm', () => {
  test('holds two labelled password fields with autofill hints and a hint of the length', async () => {
    await renderForm()

    expect(screen.getByLabelText('Новий пароль')).toHaveAttribute(
      'autocomplete',
      'new-password',
    )
    expect(screen.getByLabelText('Новий пароль')).toHaveAccessibleDescription(
      'Щонайменше 8 символів',
    )
    expect(screen.getByLabelText('Повторіть новий пароль')).toHaveAttribute(
      'autocomplete',
      'new-password',
    )
  })

  test('sends only the password, never the repeat', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await renderForm()

    fillPasswords('new password')
    submit()

    await waitFor(() => expect(countRequests(fetchMock, RESET_PATH)).toBe(1))

    const request = fetchMock.mock.calls[0]?.[0]

    expect(request?.method).toBe('POST')
    expect(await request?.json()).toEqual({ password: 'new password' })
  })

  test('stops blank fields at the fields and sends nothing', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await renderForm()

    submit()

    await waitFor(() => expect(screen.getByLabelText('Новий пароль')).toBeInvalid())

    expect(screen.getByLabelText('Новий пароль')).toHaveAccessibleDescription(
      /Обов'язкове поле/,
    )
    expect(screen.getByLabelText('Повторіть новий пароль')).toBeInvalid()
    expect(countRequests(fetchMock, RESET_PATH)).toBe(0)
  })

  test('stops a short password at its field', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await renderForm()

    fillPasswords('short')
    submit()

    await waitFor(() => expect(screen.getByLabelText('Новий пароль')).toBeInvalid())

    expect(screen.getByLabelText('Новий пароль')).toHaveAccessibleDescription(
      /Занадто коротке значення/,
    )
    expect(countRequests(fetchMock, RESET_PATH)).toBe(0)
  })

  test('stops a repeat that differs at the repeat field', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await renderForm()

    fillPasswords('new password', 'other password')
    submit()

    await waitFor(() => {
      expect(screen.getByLabelText('Повторіть новий пароль')).toBeInvalid()
    })

    expect(
      screen.getByLabelText('Повторіть новий пароль'),
    ).toHaveAccessibleDescription('Паролі не збігаються')
    expect(screen.getByLabelText('Новий пароль')).toBeValid()
    expect(countRequests(fetchMock, RESET_PATH)).toBe(0)
  })

  test('shows the code of the server at the password field', async () => {
    stubFetchHandler(() =>
      errorResponse(400, 'VALIDATION_FAILED', { password: 'TOO_LONG' }),
    )

    await renderForm()

    fillPasswords('new password')
    submit()

    await waitFor(() => expect(screen.getByLabelText('Новий пароль')).toBeInvalid())

    expect(screen.getByLabelText('Новий пароль')).toHaveAccessibleDescription(
      /Занадто довге значення/,
    )
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.queryByText('Щось пішло не так. Спробуйте ще раз')).toBeNull()
  })

  test('says there were too many attempts on 429', async () => {
    stubFetchHandler(() => errorResponse(429, 'TOO_MANY_REQUESTS'))

    await renderForm()

    fillPasswords('new password')
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Забагато спроб. Спробуйте пізніше',
    )
  })

  test('shows a general error on 500 and keeps what was typed', async () => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    await renderForm()

    fillPasswords('new password')
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
    expect(screen.getByLabelText('Новий пароль')).toHaveValue('new password')
  })

  test('disables the button for a double submit and sends one request', async () => {
    const fetchMock = stubFetchHandler(() => new Promise<Response>(() => undefined))

    await renderForm()

    fillPasswords('new password')
    submit()

    const button = await screen.findByRole('button', { name: SUBMIT_NAME })

    await waitFor(() => expect(button).toBeDisabled())

    fireEvent.click(button)
    fireEvent.submit(button)

    expect(countRequests(fetchMock, RESET_PATH)).toBe(1)
  })
})
