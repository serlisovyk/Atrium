import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import type { RenderRouteOptions } from '@app/types'
import { useAuthStore } from '@shared/session'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { fakeSocket } from '@shared/testing/fake-socket'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'

const ACCOUNT_PATH = '/api/v1/account'

const LOGOUT_PATH = '/api/v1/auth/logout'

const REFRESH_PATH = '/api/v1/auth/refresh'

const SECURITY_URL = '/account/security'

const PASSWORD_LABEL = 'Поточний пароль'

function stubDeletion(answer: () => Response | Promise<Response>) {
  return stubFetchHandler((request) => {
    const { pathname } = new URL(request.url)

    if (pathname === ACCOUNT_PATH && request.method === 'DELETE') return answer()

    return Response.json({}, { status: 404 })
  })
}

function deleted() {
  return new Response(null, { status: 204 })
}

async function renderSection(options?: RenderRouteOptions) {
  const result = await renderRoute(SECURITY_URL, options)

  const section = within(
    await screen.findByRole('region', { name: 'Видалити акаунт' }),
  )

  return { ...result, section }
}

async function openDialog() {
  const { section, ...result } = await renderSection()

  const opener = section.getByRole('button', { name: 'Видалити акаунт' })

  opener.focus()
  fireEvent.click(opener)

  const dialog = within(await screen.findByRole('dialog'))

  return { ...result, dialog, opener }
}

type Dialog = Awaited<ReturnType<typeof openDialog>>['dialog']

function submitButton(dialog: Dialog) {
  return dialog.getByRole('button', { name: /Видалити назавжди/ })
}

function type(dialog: Dialog, password: string) {
  fireEvent.change(dialog.getByLabelText(PASSWORD_LABEL), {
    target: { value: password },
  })
}

function confirmWith(dialog: Dialog, password: string) {
  type(dialog, password)
  fireEvent.click(submitButton(dialog))
}

describe('DeleteAccountSection', () => {
  test('says what is deleted and what stays, last on the page', async () => {
    const { section } = await renderSection()

    expect(section.getByRole('heading', { level: 2 })).toHaveTextContent(
      'Видалити акаунт',
    )
    expect(section.getByText(/де ви самі/)).toBeVisible()
    expect(section.getByText(/«Видалений користувач»/)).toBeVisible()
    expect(screen.getAllByRole('region').at(-1)).toHaveAccessibleName(
      'Видалити акаунт',
    )
  })

  test('gives a server admin an explanation and no button', async () => {
    const { section } = await renderSection({ isServerAdmin: true })

    expect(section.getByText(/адміністратор сервера/)).toBeVisible()
    expect(section.queryByRole('button')).not.toBeInTheDocument()
  })

  test('keeps the submit disabled until a password is typed', async () => {
    const { dialog } = await openDialog()

    expect(submitButton(dialog)).toBeDisabled()

    type(dialog, 'secret')

    expect(submitButton(dialog)).toBeEnabled()
  })

  test('gives the focus back to the button after it is closed', async () => {
    const { dialog, opener } = await openDialog()

    fireEvent.click(dialog.getByRole('button', { name: 'Закрити' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })

  test('shows a wrong password at the field and keeps the session', async () => {
    stubDeletion(() =>
      errorResponse(400, 'VALIDATION_FAILED', {
        currentPassword: 'WRONG_PASSWORD',
      }),
    )

    const { dialog } = await openDialog()

    fakeSocket.connect.mockClear()
    confirmWith(dialog, 'wrong password')

    await waitFor(() => {
      expect(dialog.getByLabelText(PASSWORD_LABEL)).toBeInvalid()
    })

    expect(dialog.getByRole('alert')).toHaveTextContent('Поточний пароль невірний')
    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
    expect(fakeSocket.connect).toHaveBeenCalledTimes(1)
  })

  test('keeps what was typed and shows an alert on a network error', async () => {
    stubDeletion(() => Promise.reject(new TypeError('Failed to fetch')))

    const { dialog } = await openDialog()

    confirmWith(dialog, 'right password')

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
    expect(dialog.getByLabelText(PASSWORD_LABEL)).toHaveValue('right password')
    expect(submitButton(dialog)).toBeEnabled()
  })

  test('sends the deletion only once while it runs', async () => {
    const fetchMock = stubDeletion(deleted)
    const release = holdRequests(fetchMock, ACCOUNT_PATH)

    const { dialog, router } = await openDialog()

    confirmWith(dialog, 'right password')

    await waitFor(() => expect(submitButton(dialog)).toBeDisabled())

    fireEvent.click(submitButton(dialog))
    release()

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))

    expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1)
  })

  test('lists the workspaces to hand over, each with a link to its settings', async () => {
    stubDeletion(() =>
      errorResponse(409, 'OWNS_WORKSPACES', {
        workspaces: [
          { slug: 'ada-lab', name: 'Ada Lab' },
          { slug: 'study', name: 'Study' },
        ],
      }),
    )

    const { dialog } = await openDialog()

    confirmWith(dialog, 'right password')

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Передайте власність або видаліть простір',
    )
    expect(dialog.getByRole('link', { name: 'Ada Lab' })).toHaveAttribute(
      'href',
      '/workspaces/ada-lab/settings',
    )
    expect(dialog.getByRole('link', { name: 'Study' })).toHaveAttribute(
      'href',
      '/workspaces/study/settings',
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  test('explains a refusal to a server admin that the page did not know of', async () => {
    stubDeletion(() => errorResponse(409, 'CANNOT_DELETE_SERVER_ADMIN'))

    const { dialog } = await openDialog()

    confirmWith(dialog, 'right password')

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Адміністратор сервера не може видалити акаунт',
    )
    expect(dialog.queryByRole('list')).not.toBeInTheDocument()
  })

  test('goes to the login with the message and sends no logout or refresh', async () => {
    const fetchMock = stubDeletion(deleted)

    localStorage.setItem('atrium.recent.someone', '[]')

    const { dialog, router } = await openDialog()

    confirmWith(dialog, 'right password')

    expect(await screen.findByText('Акаунт видалено.')).toHaveAttribute(
      'role',
      'status',
    )
    expect(router.state.location.pathname).toBe('/login')
    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(localStorage.getItem('atrium.recent.someone')).toBeNull()
    expect(countRequests(fetchMock, LOGOUT_PATH)).toBe(0)
    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(0)
  })

  test('closes the socket before the server can end it', async () => {
    let closedBeforeAnswer = 0

    stubDeletion(() => {
      closedBeforeAnswer = fakeSocket.disconnect.mock.calls.length

      return deleted()
    })

    const { dialog, router } = await openDialog()

    fakeSocket.disconnect.mockClear()
    confirmWith(dialog, 'right password')

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))

    expect(closedBeforeAnswer).toBe(1)
  })
})
