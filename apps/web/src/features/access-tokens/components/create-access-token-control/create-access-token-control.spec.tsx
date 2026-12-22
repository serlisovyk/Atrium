import { QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import { MS_PER_DAY } from '@shared/constants'
import { createTestQueryClient } from '@shared/testing/create-test-query-client'
import { fillField } from '@shared/testing/fill-field'
import { pickDate } from '@shared/testing/pick-date'
import { SECRET_TOKEN, stubAccessTokensApi } from '../../testing'
import { CreateAccessTokenControl } from './create-access-token-control'

const NOW = new Date(2026, 11, 21, 12)

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  })
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  Reflect.deleteProperty(navigator, 'clipboard')
})

function renderControl() {
  const api = stubAccessTokensApi()

  const queryClient = createTestQueryClient()

  render(
    <QueryClientProvider client={queryClient}>
      <CreateAccessTokenControl />
    </QueryClientProvider>,
  )

  return { ...api, queryClient }
}

function openDialog() {
  fireEvent.click(screen.getByRole('button', { name: 'Створити токен' }))

  return within(screen.getByRole('dialog'))
}

function check(name: string) {
  fireEvent.click(screen.getByRole('checkbox', { name }))
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Створити' }))
}

function createToken(expiry?: string) {
  const dialog = openDialog()

  fillField('Назва', 'Claude Desktop')
  check('Задачі: Читання')

  if (expiry) {
    fireEvent.change(dialog.getByLabelText('Термін дії'), {
      target: { value: expiry },
    })
  }

  return dialog
}

describe('CreateAccessTokenControl', () => {
  test('opens a dialog with the name focused, no scope checked and no term', () => {
    renderControl()

    const dialog = openDialog()

    expect(dialog.getByRole('heading', { name: 'Новий токен' })).toBeVisible()
    expect(dialog.getByLabelText('Назва')).toHaveFocus()
    expect(dialog.getAllByRole('checkbox')).toHaveLength(10)
    expect(
      dialog
        .getAllByRole('checkbox')
        .filter((box) => box instanceof HTMLInputElement && box.checked),
    ).toHaveLength(0)
    expect(dialog.getByLabelText('Термін дії')).toHaveValue('none')
    expect(dialog.queryByLabelText('Дата завершення')).toBeNull()
  })

  test('checks the read cell of an area when its write cell is checked', () => {
    renderControl()

    openDialog()

    check('Задачі: Запис')

    expect(screen.getByRole('checkbox', { name: 'Задачі: Читання' })).toBeChecked()
    expect(
      screen.getByRole('checkbox', { name: 'Проєкти: Читання' }),
    ).not.toBeChecked()
  })

  test('keeps the read cell checked while the write cell is', () => {
    renderControl()

    openDialog()

    check('Задачі: Запис')
    check('Задачі: Читання')

    expect(screen.getByRole('checkbox', { name: 'Задачі: Читання' })).toBeChecked()
  })

  test('checks every cell with select all', () => {
    renderControl()

    const dialog = openDialog()

    fireEvent.click(dialog.getByRole('button', { name: 'Вибрати все' }))

    for (const box of dialog.getAllByRole('checkbox')) expect(box).toBeChecked()

    expect(dialog.getByRole('button', { name: 'Зняти все' })).toBeVisible()
  })

  test('shows the errors of an empty form and sends nothing', async () => {
    const { requests } = renderControl()

    openDialog()
    submit()

    expect(await screen.findAllByRole('alert')).toHaveLength(2)
    expect(screen.getByLabelText('Назва')).toBeInvalid()
    expect(screen.getAllByText("Обов'язкове поле")).toHaveLength(2)
    expect(requests.filter((request) => request.startsWith('POST'))).toEqual([])
  })

  test('shows the date field only for a custom date and requires it', async () => {
    const { requests } = renderControl()

    const dialog = createToken('custom')

    expect(dialog.getByRole('combobox', { name: 'Дата завершення' })).toBeVisible()

    submit()

    expect(
      await dialog.findByText("Обов'язкове поле", { selector: '[role=alert]' }),
    ).toBeVisible()
    expect(requests.filter((request) => request.startsWith('POST'))).toEqual([])
  })

  test('sends a token without a term with a null expiry', async () => {
    const { created } = renderControl()

    createToken()
    submit()

    await screen.findByLabelText('Ваш токен')

    expect(created).toEqual([
      {
        name: 'Claude Desktop',
        scopes: [ACCESS_TOKEN_SCOPE.TASKS_READ],
        expiresAt: null,
      },
    ])
  })

  test.each([
    ['days30', 30],
    ['days90', 90],
  ])('sends the %s preset counted from now', async (expiry, days) => {
    const { created } = renderControl()

    createToken(expiry)
    submit()

    await screen.findByLabelText('Ваш токен')

    expect(created).toMatchObject([
      { expiresAt: new Date(NOW.getTime() + days * MS_PER_DAY).toISOString() },
    ])
  })

  test('sends the end of the chosen day in the local time for a custom date', async () => {
    const { created } = renderControl()

    createToken('custom')
    pickDate('Дата завершення', 'Завтра')
    submit()

    await screen.findByLabelText('Ваш токен')

    expect(created).toMatchObject([
      { expiresAt: new Date(2026, 11, 22, 23, 59, 59, 999).toISOString() },
    ])
  })

  test('shows an API error as a form alert and keeps the form', async () => {
    const { failCreate } = renderControl()

    failCreate(true)

    createToken()
    submit()

    expect(
      await screen.findByText('Щось пішло не так. Спробуйте ще раз'),
    ).toBeVisible()
    expect(screen.getByLabelText('Назва')).toHaveValue('Claude Desktop')
  })

  test('shows the secret once with a warning and a copy button', async () => {
    renderControl()

    createToken()
    submit()

    const secret = await screen.findByLabelText('Ваш токен')

    expect(secret).toHaveValue(SECRET_TOKEN)
    expect(secret).toHaveAttribute('readonly')
    expect(screen.getByText(/показано лише раз/)).toBeVisible()
    expect(screen.queryByLabelText('Назва')).toBeNull()
  })

  test('copies the secret and says so', async () => {
    const writeText = vi.fn(() => Promise.resolve())

    stubClipboard(writeText)
    renderControl()

    createToken()
    submit()
    await screen.findByLabelText('Ваш токен')

    fireEvent.click(screen.getByRole('button', { name: 'Копіювати' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Скопійовано')
    expect(writeText).toHaveBeenCalledExactlyOnceWith(SECRET_TOKEN)
  })

  test('says so when the clipboard refuses', async () => {
    stubClipboard(() => Promise.reject(new Error('denied')))
    renderControl()

    createToken()
    submit()
    await screen.findByLabelText('Ваш токен')

    fireEvent.click(screen.getByRole('button', { name: 'Копіювати' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося скопіювати',
    )
  })

  test('drops the secret on done: it is in no field, no cache and no storage', async () => {
    const { queryClient } = renderControl()

    createToken()
    submit()
    await screen.findByLabelText('Ваш токен')

    fireEvent.click(screen.getByRole('button', { name: 'Готово' }))

    await waitFor(() => expect(screen.queryByLabelText('Ваш токен')).toBeNull())

    expect(document.body.innerHTML).not.toContain(SECRET_TOKEN)
    expect(queryClient.getMutationCache().getAll()).toEqual([])
    expect(JSON.stringify(queryClient.getQueryCache().getAll())).not.toContain(
      SECRET_TOKEN,
    )
    expect(JSON.stringify(localStorage)).not.toContain(SECRET_TOKEN)
    expect(JSON.stringify(sessionStorage)).not.toContain(SECRET_TOKEN)
  })

  test('drops the secret at once even while the closed dialog still keeps its body for the exit animation', async () => {
    const realGetComputedStyle = window.getComputedStyle.bind(window)

    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = realGetComputedStyle(element, pseudo)

      return new Proxy(style, {
        get: (target, property) => {
          if (property === 'transitionDuration') return '0.2s'

          const value: unknown = Reflect.get(target, property)

          return typeof value === 'function' ? value.bind(target) : value
        },
      })
    })

    renderControl()

    createToken()
    submit()
    await screen.findByLabelText('Ваш токен')

    fireEvent.click(screen.getByRole('button', { name: 'Готово' }))

    await waitFor(() => expect(screen.queryByLabelText('Ваш токен')).toBeNull())

    expect(document.body.innerHTML).not.toContain(SECRET_TOKEN)
  })

  test('opens an empty form after the secret was closed', async () => {
    renderControl()

    createToken()
    submit()
    await screen.findByLabelText('Ваш токен')

    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))

    await waitFor(() => expect(screen.queryByLabelText('Ваш токен')).toBeNull())

    openDialog()

    expect(screen.getByLabelText('Назва')).toHaveValue('')
    expect(screen.queryByLabelText('Ваш токен')).toBeNull()
  })
})
