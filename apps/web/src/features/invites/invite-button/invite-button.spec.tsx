import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { errorResponse } from '@shared/testing/error-response'
import { INVITE_TOKEN } from '@shared/testing/invite.fixture'
import { stubMembersApi } from '@shared/testing/stub-members-api'
import { WORKSPACE } from '@shared/testing/workspace.fixture'

const INVITES_PATH = '/api/v1/workspaces/ada-lab/invites'

const INVITE_LINK = `${window.location.origin}/invite/${INVITE_TOKEN}`

const OPEN_BUTTON = 'Запросити'

type FetchMock = ReturnType<typeof stubMembersApi>['fetchMock']

async function renderPage(role: WorkspaceRole, path = '/w/ada-lab/members') {
  const api = stubMembersApi({ ...WORKSPACE, role })

  const result = await renderRoute(path)

  await screen.findByRole('img', { name: 'Grace' })

  return { ...api, ...result }
}

async function openDialog() {
  fireEvent.click(screen.getByRole('button', { name: OPEN_BUTTON }))

  return within(await screen.findByRole('dialog'))
}

function getOptionLabels(dialog: ReturnType<typeof within>, label: string) {
  return within(dialog.getByRole('combobox', { name: label }))
    .getAllByRole('option')
    .map(({ textContent }) => textContent)
}

function getPost(fetchMock: FetchMock) {
  return fetchMock.mock.calls
    .map(([request]) => request)
    .find(({ method }) => method === 'POST')
}

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  })
}

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
})

describe('InviteButton', () => {
  test.each(['owner', 'admin'] as const)(
    'is shown to an %s on the members page',
    async (role) => {
      await renderPage(role)

      expect(screen.getByRole('button', { name: OPEN_BUTTON })).toBeVisible()
    },
  )

  test('is shown to the owner on the overview', async () => {
    await renderPage('owner', '/w/ada-lab')

    expect(screen.getByRole('button', { name: OPEN_BUTTON })).toBeVisible()
  })

  test.each(['member', 'guest'] as const)(
    'is not shown to a %s on either page',
    async (role) => {
      await renderPage(role)

      expect(screen.queryByRole('button', { name: OPEN_BUTTON })).toBeNull()
    },
  )

  test('offers the owner admin, member or guest', async () => {
    await renderPage('owner')

    const dialog = await openDialog()

    expect(getOptionLabels(dialog, 'Роль')).toEqual([
      'Адміністратор',
      'Учасник',
      'Гість',
    ])
  })

  test('offers an admin only member or guest', async () => {
    await renderPage('admin')

    const dialog = await openDialog()

    expect(getOptionLabels(dialog, 'Роль')).toEqual(['Учасник', 'Гість'])
  })

  test('starts with a member, seven days and a single use', async () => {
    await renderPage('owner')

    const dialog = await openDialog()

    expect(dialog.getByRole('combobox', { name: 'Роль' })).toHaveValue('member')
    expect(getOptionLabels(dialog, 'Термін дії')).toEqual([
      '1 день',
      '7 днів',
      '30 днів',
    ])
    expect(dialog.getByRole('combobox', { name: 'Термін дії' })).toHaveValue('7')
    expect(getOptionLabels(dialog, 'Використання')).toEqual([
      'Одноразове',
      'Необмежене',
    ])
    expect(dialog.getByRole('combobox', { name: 'Використання' })).toHaveValue('1')
  })

  test('sends the default choice and shows the link instead of the form', async () => {
    const { fetchMock } = await renderPage('owner')

    const dialog = await openDialog()

    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await dialog.findByLabelText('Посилання')).toHaveValue(INVITE_LINK)

    const request = getPost(fetchMock)

    expect(new URL(request?.url ?? '').pathname).toBe(INVITES_PATH)
    await expect(request?.json()).resolves.toEqual({
      role: 'member',
      expiresInDays: 7,
      maxUses: 1,
    })
    expect(dialog.queryByRole('combobox')).toBeNull()
  })

  test('sends the chosen role, validity and an unlimited use', async () => {
    const { fetchMock } = await renderPage('owner')

    const dialog = await openDialog()

    fireEvent.change(dialog.getByRole('combobox', { name: 'Роль' }), {
      target: { value: 'guest' },
    })
    fireEvent.change(dialog.getByRole('combobox', { name: 'Термін дії' }), {
      target: { value: '30' },
    })
    fireEvent.change(dialog.getByRole('combobox', { name: 'Використання' }), {
      target: { value: 'unlimited' },
    })
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    await dialog.findByLabelText('Посилання')
    await expect(getPost(fetchMock)?.json()).resolves.toEqual({
      role: 'guest',
      expiresInDays: 30,
      maxUses: null,
    })
  })

  test('copies the link and says so', async () => {
    const writeText = vi.fn(() => Promise.resolve())

    stubClipboard(writeText)
    await renderPage('owner')

    const dialog = await openDialog()

    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))
    await dialog.findByLabelText('Посилання')
    fireEvent.click(dialog.getByRole('button', { name: 'Скопіювати' }))

    expect(await dialog.findByRole('status')).toHaveTextContent('Скопійовано')
    expect(writeText).toHaveBeenCalledWith(INVITE_LINK)
  })

  test('shows an alert when the clipboard refuses', async () => {
    stubClipboard(() => Promise.reject(new Error('denied')))
    await renderPage('owner')

    const dialog = await openDialog()

    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))
    await dialog.findByLabelText('Посилання')
    fireEvent.click(dialog.getByRole('button', { name: 'Скопіювати' }))

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Не вдалося скопіювати',
    )
    expect(dialog.queryByRole('status')).toBeNull()
  })

  test('drops the link when the dialog is closed', async () => {
    await renderPage('owner')

    const dialog = await openDialog()

    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))
    await dialog.findByLabelText('Посилання')
    fireEvent.click(dialog.getByRole('button', { name: 'Готово' }))

    await waitFor(() => {
      expect(screen.queryByLabelText('Посилання')).toBeNull()
    })

    const reopened = await openDialog()

    expect(reopened.getByRole('combobox', { name: 'Роль' })).toBeVisible()
    expect(reopened.queryByLabelText('Посилання')).toBeNull()
  })

  test('shows an alert and keeps the form when the creation fails', async () => {
    const { fetchMock } = await renderPage('owner')

    const dialog = await openDialog()

    fetchMock.mockImplementationOnce(() =>
      Promise.resolve(errorResponse(500, 'INTERNAL')),
    )
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
    expect(dialog.getByRole('combobox', { name: 'Роль' })).toBeVisible()
    expect(dialog.queryByLabelText('Посилання')).toBeNull()
  })
})
