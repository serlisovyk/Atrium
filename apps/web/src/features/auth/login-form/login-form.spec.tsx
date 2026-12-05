import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/api'
import { i18n } from '@shared/i18n'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { fillField } from '@shared/testing/fill-field'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { LoginForm } from './login-form'

const LOGIN_PATH = '/api/v1/auth/login'

const SUBMIT_NAME = /Увійти/

async function renderLoginForm() {
  await renderWithRouter(<LoginForm />)
}

function fillCredentials() {
  fillField('Електронна пошта', 'ada@example.com')
  fillField('Пароль', 'correct horse')
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: SUBMIT_NAME }))
}

afterEach(() => {
  useAuthStore.getState().clear()
})

describe('LoginForm', () => {
  test('has labelled fields that a browser can fill in', async () => {
    await renderLoginForm()

    expect(screen.getByLabelText('Електронна пошта')).toHaveAttribute(
      'autocomplete',
      'email',
    )
    expect(screen.getByLabelText('Пароль')).toHaveAttribute(
      'autocomplete',
      'current-password',
    )
    expect(screen.getByLabelText('Пароль')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Показати' })).toBeInTheDocument()
  })

  test('shows the errors of an empty form at the fields and sends nothing', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    await renderLoginForm()

    submit()

    const email = screen.getByLabelText('Електронна пошта')
    const password = screen.getByLabelText('Пароль')

    await waitFor(() => {
      expect(email).toHaveFocus()
    })

    expect(email).toBeInvalid()
    expect(email).toHaveAccessibleDescription("Обов'язкове поле")
    expect(password).toBeInvalid()
    expect(password).toHaveAccessibleDescription("Обов'язкове поле")
    expect(countRequests(fetchMock, LOGIN_PATH)).toBe(0)
  })

  test('shows the field errors in the current language', async () => {
    await i18n.changeLanguage('en')
    await renderLoginForm()

    fillField('Email', 'ada')
    fireEvent.click(screen.getByRole('button', { name: /Log in/ }))

    expect(await screen.findByText('Enter a valid email address')).toBeVisible()
    expect(screen.getByText('This field is required')).toBeVisible()
  })

  test('sends the email trimmed and in lower case', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    await renderLoginForm()

    fillField('Електронна пошта', '  Ada@Example.COM ')
    fillField('Пароль', 'correct horse')
    submit()

    await waitFor(() => {
      expect(countRequests(fetchMock, LOGIN_PATH)).toBe(1)
    })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(await request?.json()).toEqual({
      email: 'ada@example.com',
      password: 'correct horse',
    })
  })

  test('shows a neutral alert for wrong credentials and no field error', async () => {
    stubFetchHandler(() => errorResponse(401, 'INVALID_CREDENTIALS'))

    await renderLoginForm()

    fillCredentials()
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Невірна пошта або пароль',
    )
    expect(screen.getByLabelText('Електронна пошта')).toBeValid()
    expect(screen.getByLabelText('Пароль')).toBeValid()
  })

  test('says there were too many attempts on 429', async () => {
    stubFetchHandler(() => errorResponse(429, 'TOO_MANY_REQUESTS'))

    await renderLoginForm()

    fillCredentials()
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Забагато спроб. Спробуйте пізніше',
    )
  })

  test('shows a general error on 500', async () => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    await renderLoginForm()

    fillCredentials()
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
  })

  test('shows a general error when the network fails', async () => {
    stubFetchHandler(() => {
      throw new TypeError('Failed to fetch')
    })

    await renderLoginForm()

    fillCredentials()
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
  })

  test('shows the field codes of the server at their fields', async () => {
    stubFetchHandler(() =>
      errorResponse(400, 'VALIDATION_FAILED', { email: 'INVALID_EMAIL' }),
    )

    await renderLoginForm()

    fillCredentials()
    submit()

    await waitFor(() => {
      expect(screen.getByLabelText('Електронна пошта')).toBeInvalid()
    })

    expect(screen.getByLabelText('Електронна пошта')).toHaveAccessibleDescription(
      'Введіть дійсну адресу пошти',
    )
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.queryByText('Щось пішло не так. Спробуйте ще раз')).toBeNull()
  })

  test('disables the button, shows a spinner and sends one request for a double submit', async () => {
    const fetchMock = stubFetchHandler(() => new Promise<Response>(() => undefined))

    await renderLoginForm()

    fillCredentials()
    submit()

    const button = await screen.findByRole('button', { name: SUBMIT_NAME })

    await waitFor(() => {
      expect(button).toBeDisabled()
    })

    expect(screen.getByRole('status', { name: 'Зачекайте' })).toBeInTheDocument()

    fireEvent.click(button)
    fireEvent.submit(button)

    expect(countRequests(fetchMock, LOGIN_PATH)).toBe(1)
  })

  test('clears the alert when the next submit starts', async () => {
    let answer = () => errorResponse(401, 'INVALID_CREDENTIALS')

    stubFetchHandler(() => answer())

    await renderLoginForm()

    fillCredentials()
    submit()

    await screen.findByRole('alert')

    answer = () => Response.json(AUTH_RESPONSE)
    submit()

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })
})
