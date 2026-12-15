import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { errorResponse } from '@shared/testing/error-response'
import { holdRequests } from '@shared/testing/hold-requests'
import { REGULAR_MEMBER } from '@features/members/testing'
import { stubMembersApi } from '@features/invites/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const MEMBERS_PATH = '/api/v1/workspaces/ada-lab/members'

const INVITES_PATH = '/api/v1/workspaces/ada-lab/invites'

const ROLE_MENU = /Змінити роль/

const REMOVE_BUTTON = /Видалити:/

async function renderMembersPage(role: WorkspaceRole) {
  const api = stubMembersApi({ ...WORKSPACE, role })

  const result = await renderRoute('/workspaces/ada-lab/members')

  await screen.findByRole('img', { name: 'Grace' })

  return { ...api, ...result }
}

function getRow(name: string) {
  const row = within(screen.getByRole('main'))
    .getByRole('img', { name })
    .closest('li')

  if (!row) throw new Error(`No row for ${name}`)

  return within(row)
}

const MENU_ITEMS = '[role="menu"] *'

function getRoleLabels(row: ReturnType<typeof getRow>) {
  return row
    .getAllByRole('menuitemradio', { hidden: true })
    .map(({ textContent }) => textContent)
}

function getRequests(fetchMock: ReturnType<typeof stubMembersApi>['fetchMock']) {
  return fetchMock.mock.calls.map(([request]) => request)
}

function getRequestsOfMethod(
  fetchMock: ReturnType<typeof stubMembersApi>['fetchMock'],
  requestMethod: string,
) {
  return getRequests(fetchMock).filter(({ method }) => method === requestMethod)
}

describe('MembersPage', () => {
  test.each(['owner', 'admin', 'member', 'guest'] as const)(
    'links the %s to the help about roles',
    async (role) => {
      await renderMembersPage(role)

      expect(screen.getByRole('link', { name: 'Що таке ролі?' })).toHaveAttribute(
        'href',
        '/help/workspaces',
      )
    },
  )

  test('shows every role the same list under one heading', async () => {
    await renderMembersPage('guest')

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Учасники' })).toBeVisible()
    expect(screen.getAllByRole('listitem')).toHaveLength(5)
    expect(getRow('Ada').getByText('Власник')).toBeVisible()
    expect(
      getRow('Margaret').getByText('Гість', { ignore: MENU_ITEMS }),
    ).toBeVisible()
  })

  test('shows five placeholder rows in place of the members and the invites while they load', async () => {
    const { fetchMock } = stubMembersApi(WORKSPACE)
    const release = holdRequests(fetchMock, MEMBERS_PATH, INVITES_PATH)

    await renderRoute('/workspaces/ada-lab/members')

    const lists = screen.getAllByRole('status', { name: 'Завантаження' })

    expect(lists).toHaveLength(2)

    for (const list of lists) expect(list.children).toHaveLength(5)

    expect(screen.queryByRole('listitem')).toBeNull()

    release()

    expect(await screen.findByRole('img', { name: 'Grace' })).toBeVisible()
    expect(screen.queryByRole('status', { name: 'Завантаження' })).toBeNull()
  })

  test('lets the members slide in when the screen opens', async () => {
    await renderMembersPage('guest')

    const rows = screen.getAllByRole('listitem')

    expect(rows).toHaveLength(5)

    for (const row of rows) expect(row).toHaveAttribute('data-row-motion', 'enter')
  })

  test('gives the owner a role menu and a remove button on every other row', async () => {
    await renderMembersPage('owner')

    for (const name of ['Grace', 'Alan', 'Linus', 'Margaret']) {
      expect(
        getRow(name).getByRole('button', { name: `Змінити роль: ${name}` }),
      ).toBeVisible()
      expect(
        getRow(name).getByRole('button', { name: `Видалити: ${name}` }),
      ).toBeVisible()
    }

    expect(getRow('Ada').queryByRole('button')).toBeNull()
  })

  test('lets the owner give admin, member or guest', async () => {
    await renderMembersPage('owner')

    const row = getRow('Linus')

    expect(getRoleLabels(row)).toEqual(['Адміністратор', 'Учасник', 'Гість'])
    expect(
      row.getByRole('menuitemradio', { name: 'Учасник', hidden: true }),
    ).toHaveAttribute('aria-checked', 'true')
  })

  test('keeps the admin away from the owner and from other admins', async () => {
    await renderMembersPage('admin')

    expect(getRow('Ada').queryByRole('button')).toBeNull()
    expect(getRow('Grace').queryByRole('button')).toBeNull()
    expect(getRow('Alan').queryByRole('button')).toBeNull()
    expect(getRow('Linus').getByRole('button', { name: ROLE_MENU })).toBeVisible()
    expect(
      getRow('Linus').getByRole('button', { name: REMOVE_BUTTON }),
    ).toBeVisible()
    expect(getRow('Margaret').getByRole('button', { name: ROLE_MENU })).toBeVisible()
  })

  test('lets an admin give only member or guest', async () => {
    await renderMembersPage('admin')

    expect(getRoleLabels(getRow('Margaret'))).toEqual(['Учасник', 'Гість'])
  })

  test.each(['member', 'guest'] as const)(
    'shows a %s no role menu and no remove button',
    async (role) => {
      await renderMembersPage(role)

      expect(screen.queryByRole('button', { name: ROLE_MENU })).toBeNull()
      expect(screen.queryByRole('button', { name: REMOVE_BUTTON })).toBeNull()
      expect(
        within(screen.getByRole('main')).queryByRole('menuitemradio', {
          hidden: true,
        }),
      ).toBeNull()
    },
  )

  test('sends the chosen role and shows the new one', async () => {
    const { fetchMock } = await renderMembersPage('owner')

    fireEvent.click(
      getRow('Linus').getByRole('menuitemradio', {
        name: 'Гість',
        hidden: true,
      }),
    )

    await waitFor(() => {
      expect(
        getRow('Linus').getByText('Гість', { ignore: MENU_ITEMS }),
      ).toBeVisible()
    })

    const [request] = getRequestsOfMethod(fetchMock, 'PATCH')

    expect(new URL(request?.url ?? '').pathname).toBe(
      `${MEMBERS_PATH}/${REGULAR_MEMBER.userId}`,
    )
    await expect(request?.json()).resolves.toEqual({ role: 'guest' })
  })

  test('removes a member only after the confirmation', async () => {
    const { fetchMock } = await renderMembersPage('owner')

    fireEvent.click(screen.getByRole('button', { name: 'Видалити: Linus' }))

    const dialog = within(await screen.findByRole('dialog'))

    expect(dialog.getByText(/Linus/)).toBeVisible()
    expect(getRequestsOfMethod(fetchMock, 'DELETE')).toHaveLength(0)

    fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

    await waitFor(() => {
      expect(screen.queryByRole('img', { name: 'Linus' })).toBeNull()
    })

    const [request] = getRequestsOfMethod(fetchMock, 'DELETE')

    expect(new URL(request?.url ?? '').pathname).toBe(
      `${MEMBERS_PATH}/${REGULAR_MEMBER.userId}`,
    )
    expect(screen.getAllByRole('listitem')).toHaveLength(4)
  })

  test('keeps the member when the confirmation is closed', async () => {
    const { fetchMock } = await renderMembersPage('owner')

    fireEvent.click(screen.getByRole('button', { name: 'Видалити: Linus' }))
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Закрити',
      }),
    )

    expect(getRequestsOfMethod(fetchMock, 'DELETE')).toHaveLength(0)
    expect(screen.getByRole('img', { name: 'Linus' })).toBeVisible()
  })

  test('shows an alert and keeps the list when a role change fails', async () => {
    const { fetchMock } = await renderMembersPage('owner')

    fetchMock.mockImplementationOnce(() =>
      Promise.resolve(errorResponse(500, 'INTERNAL')),
    )

    fireEvent.click(
      getRow('Linus').getByRole('menuitemradio', {
        name: 'Гість',
        hidden: true,
      }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося виконати дію',
    )
    expect(
      getRow('Linus').getByText('Учасник', { ignore: MENU_ITEMS }),
    ).toBeVisible()
  })

  test.each(['admin', 'member', 'guest'] as const)(
    'lets a %s leave the workspace and opens the root',
    async (role) => {
      const { fetchMock, router } = await renderMembersPage(role)

      fireEvent.click(screen.getByRole('button', { name: 'Вийти з простору' }))

      const dialog = within(await screen.findByRole('dialog'))

      fireEvent.click(dialog.getByRole('button', { name: 'Вийти' }))

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Створіть простір' }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe('/')

      const [request] = getRequestsOfMethod(fetchMock, 'DELETE')

      expect(new URL(request?.url ?? '').pathname).toBe(`${MEMBERS_PATH}/me`)
    },
  )

  test('does not offer the owner to leave', async () => {
    await renderMembersPage('owner')

    expect(screen.queryByRole('button', { name: 'Вийти з простору' })).toBeNull()
  })

  test('shows an alert and stays when leaving fails', async () => {
    const { fetchMock, router } = await renderMembersPage('member')

    fetchMock.mockImplementationOnce(() =>
      Promise.resolve(errorResponse(500, 'INTERNAL')),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Вийти з простору' }))
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Вийти',
      }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося виконати дію',
    )
    expect(router.state.location.pathname).toBe('/workspaces/ada-lab/members')
  })
})
