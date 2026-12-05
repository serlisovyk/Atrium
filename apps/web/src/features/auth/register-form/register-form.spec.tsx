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
import { RegisterForm } from './register-form'

const REGISTER_PATH = '/api/v1/auth/register'

const SUBMIT_NAME = /Зареєструватися/

async function renderRegisterForm() {
  await renderWithRouter(<RegisterForm />)
}

function fillDetails() {
  fillField("Ім'я", 'Ada')
  fillField('Електронна пошта', 'ada@example.com')
  fillField('Пароль', 'correct horse')
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: SUBMIT_NAME }))
}

afterEach(() => {
  useAuthStore.getState().clear()
})

describe('RegisterForm', () => {
  test('has labelled fields that a browser can fill in and a hint for the password', async () => {
    await renderRegisterForm()

    expect(screen.getByLabelText("Ім'я")).toHaveAttribute('autocomplete', 'name')
    expect(screen.getByLabelText('Електронна пошта')).toHaveAttribute(
      'autocomplete',
      'email',
    )
    expect(screen.getByLabelText('Пароль')).toHaveAttribute(
      'autocomplete',
      'new-password',
    )
    expect(screen.getByLabelText('Пароль')).toHaveAccessibleDescription(
      'Щонайменше 8 символів',
    )
    expect(screen.getByRole('button', { name: 'Показати' })).toBeInTheDocument()
    expect(screen.queryByLabelText(/Повторіть/)).not.toBeInTheDocument()
  })

  test('shows the errors of an empty form at the fields and sends nothing', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    await renderRegisterForm()

    submit()

    const name = screen.getByLabelText("Ім'я")

    await waitFor(() => {
      expect(name).toHaveFocus()
    })

    expect(name).toHaveAccessibleDescription("Обов'язкове поле")
    expect(screen.getByLabelText('Електронна пошта')).toHaveAccessibleDescription(
      "Обов'язкове поле",
    )
    expect(screen.getByLabelText('Пароль')).toBeInvalid()
    expect(countRequests(fetchMock, REGISTER_PATH)).toBe(0)
  })

  test('shows a short password as an error at the password field', async () => {
    await renderRegisterForm()

    fillField("Ім'я", 'Ada')
    fillField('Електронна пошта', 'ada@example.com')
    fillField('Пароль', 'short')
    submit()

    expect(await screen.findByText('Занадто коротке значення')).toBeVisible()
    expect(screen.getByLabelText('Пароль')).toHaveFocus()
  })

  test('shows the field errors in the current language', async () => {
    await i18n.changeLanguage('en')
    await renderRegisterForm()

    fireEvent.click(screen.getByRole('button', { name: /Register/ }))

    expect(await screen.findAllByText('This field is required')).not.toHaveLength(0)
  })

  test('sends the trimmed name and the lower case email', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    await renderRegisterForm()

    fillField("Ім'я", '  Ada ')
    fillField('Електронна пошта', 'ADA@example.com')
    fillField('Пароль', 'correct horse')
    submit()

    await waitFor(() => {
      expect(countRequests(fetchMock, REGISTER_PATH)).toBe(1)
    })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(await request?.json()).toEqual({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'correct horse',
    })
  })

  test('shows a taken email at the email field and no alert', async () => {
    stubFetchHandler(() => errorResponse(409, 'CONFLICT', { email: 'EMAIL_TAKEN' }))

    await renderRegisterForm()

    fillDetails()
    submit()

    const email = screen.getByLabelText('Електронна пошта')

    await waitFor(() => {
      expect(email).toBeInvalid()
    })

    expect(email).toHaveAccessibleDescription('Ця пошта вже зареєстрована')
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.getByLabelText("Ім'я")).toBeValid()
  })

  test('says there were too many attempts on 429', async () => {
    stubFetchHandler(() => errorResponse(429, 'TOO_MANY_REQUESTS'))

    await renderRegisterForm()

    fillDetails()
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Забагато спроб. Спробуйте пізніше',
    )
  })

  test('shows a general error on 500 and when the network fails', async () => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    await renderRegisterForm()

    fillDetails()
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )

    stubFetchHandler(() => {
      throw new TypeError('Failed to fetch')
    })

    fireEvent.change(screen.getByLabelText('Пароль'), {
      target: { value: 'another horse' },
    })
    submit()

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Щось пішло не так. Спробуйте ще раз',
      )
    })
  })

  test('disables the button, shows a spinner and sends one request for a double submit', async () => {
    const fetchMock = stubFetchHandler(() => new Promise<Response>(() => undefined))

    await renderRegisterForm()

    fillDetails()
    submit()

    const button = await screen.findByRole('button', { name: SUBMIT_NAME })

    await waitFor(() => {
      expect(button).toBeDisabled()
    })

    expect(screen.getByRole('status', { name: 'Зачекайте' })).toBeInTheDocument()

    fireEvent.click(button)
    fireEvent.submit(button)

    expect(countRequests(fetchMock, REGISTER_PATH)).toBe(1)
  })
})
