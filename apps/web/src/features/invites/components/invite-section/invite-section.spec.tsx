import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { holdRequests } from '@shared/testing/hold-requests'
import {
  INVITES,
  SINGLE_USE_INVITE,
  UNLIMITED_INVITE,
  stubMembersApi,
} from '../../testing'
import { MEMBERS } from '@features/members/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const INVITES_PATH = '/api/v1/workspaces/ada-lab/invites'

const SECTION_NAME = 'Активні запрошення'

const REVOKE_SINGLE_USE = 'Відкликати: Учасник'

interface RenderOptions {
  invites?: typeof INVITES
  path?: string
  isInvitesFailing?: boolean
}

async function renderMembersPage(
  role: WorkspaceRole,
  {
    invites = INVITES,
    path = '/workspaces/ada-lab/members',
    isInvitesFailing = false,
  }: RenderOptions = {},
) {
  const api = stubMembersApi({ ...WORKSPACE, role }, MEMBERS, invites)

  api.setIsInvitesFailing(isInvitesFailing)

  const result = await renderRoute(path)

  await screen.findByRole('img', { name: 'Grace' })

  return { ...api, ...result }
}

async function findSection() {
  return within(await screen.findByRole('region', { name: SECTION_NAME }))
}

function formatDate(isoDate: string) {
  return new Intl.DateTimeFormat('uk', { dateStyle: 'medium' }).format(
    new Date(isoDate),
  )
}

function getDeleteRequests(
  fetchMock: ReturnType<typeof stubMembersApi>['fetchMock'],
) {
  return fetchMock.mock.calls
    .map(([request]) => request)
    .filter(({ method }) => method === 'DELETE')
}

describe('InviteSection', () => {
  test.each(['owner', 'admin'] as const)(
    'lists the active invites with role, expiry, uses and author for an %s',
    async (role) => {
      await renderMembersPage(role)

      const section = await findSection()
      const [single, unlimited] = await section.findAllByRole('listitem')

      expect(single).toHaveTextContent('Учасник')
      expect(single).toHaveTextContent(
        `Діє до ${formatDate(SINGLE_USE_INVITE.expiresAt)}`,
      )
      expect(single).toHaveTextContent('Використань: 0 з 1')
      expect(single).toHaveTextContent('Автор: Ada')
      expect(unlimited).toHaveTextContent('Гість')
      expect(unlimited).toHaveTextContent(
        `Діє до ${formatDate(UNLIMITED_INVITE.expiresAt)}`,
      )
      expect(unlimited).toHaveTextContent('Використань: 2 (без ліміту)')
      expect(unlimited).toHaveTextContent('Автор: Grace')
      expect(section.queryByText(/\/invite\//)).toBeNull()
    },
  )

  test('shows the next page of invites with the show-more button', async () => {
    const invites = Array.from({ length: 51 }, (_value, index) => ({
      ...SINGLE_USE_INVITE,
      id: `6e5b4a8b-0f4c-4e5d-9b4f-${String(index).padStart(12, '0')}`,
    }))

    await renderMembersPage('owner', { invites })

    const section = await findSection()

    expect(await section.findAllByRole('listitem')).toHaveLength(50)

    fireEvent.click(section.getByRole('button', { name: 'Показати ще' }))

    await waitFor(() => {
      expect(section.getAllByRole('listitem')).toHaveLength(51)
    })

    expect(section.queryByRole('button', { name: 'Показати ще' })).toBeNull()
  })

  test.each(['member', 'guest'] as const)(
    'is not shown to a %s and asks the API for nothing',
    async (role) => {
      const { fetchMock } = await renderMembersPage(role)

      expect(screen.queryByRole('region', { name: SECTION_NAME })).toBeNull()
      expect(countRequests(fetchMock, INVITES_PATH)).toBe(0)
    },
  )

  test('is not on the overview', async () => {
    await renderMembersPage('owner', { path: '/workspaces/ada-lab' })

    expect(screen.queryByRole('region', { name: SECTION_NAME })).toBeNull()
  })

  test('says there are no active invites when the list is empty', async () => {
    await renderMembersPage('owner', { invites: [] })

    const section = await findSection()

    expect(await section.findByText('Активних запрошень немає')).toBeVisible()
    expect(section.queryByRole('listitem')).toBeNull()
  })

  test('shows five placeholder rows while the invites load', async () => {
    const api = stubMembersApi(WORKSPACE, MEMBERS, INVITES)
    const release = holdRequests(api.fetchMock, INVITES_PATH)

    await renderRoute('/workspaces/ada-lab/members')

    const section = await findSection()
    const list = section.getByRole('status', { name: 'Завантаження' })

    expect(list).toBeVisible()
    expect(list.children).toHaveLength(5)
    expect(section.queryByRole('listitem')).toBeNull()

    release()

    await section.findAllByRole('listitem')
    expect(section.queryByRole('status', { name: 'Завантаження' })).toBeNull()
  })

  test('lets the invites slide in when the screen opens', async () => {
    await renderMembersPage('owner')

    const section = await findSection()
    const rows = await section.findAllByRole('listitem')

    expect(rows).toHaveLength(INVITES.length)

    for (const row of rows) expect(row).toHaveAttribute('data-row-motion', 'enter')
  })

  test('marks an invite created after the screen opened as new', async () => {
    await renderMembersPage('owner')

    const section = await findSection()

    await section.findAllByRole('listitem')
    fireEvent.click(screen.getByRole('button', { name: 'Запросити' }))
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Створити',
      }),
    )

    await waitFor(() => {
      expect(section.getAllByRole('listitem')).toHaveLength(INVITES.length + 1)
    })

    const rows = section.getAllByRole('listitem')
    const newRows = rows.filter((row) => row.dataset.rowMotion === 'new')
    const enterRows = rows.filter((row) => row.dataset.rowMotion === 'enter')

    expect(newRows).toHaveLength(1)
    expect(enterRows).toHaveLength(INVITES.length)
  })

  test('shows an alert with a retry when the invites fail to load', async () => {
    const { setIsInvitesFailing } = await renderMembersPage('owner', {
      isInvitesFailing: true,
    })

    const section = await findSection()

    expect(await section.findByRole('alert')).toHaveTextContent(
      'Не вдалося завантажити запрошення',
    )

    setIsInvitesFailing(false)
    fireEvent.click(section.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await section.findAllByRole('listitem')).toHaveLength(2)
    expect(section.queryByRole('alert')).toBeNull()
  })

  test('revokes an invite only after the confirmation and drops its row', async () => {
    const { fetchMock } = await renderMembersPage('owner')

    const section = await findSection()

    fireEvent.click(await section.findByRole('button', { name: REVOKE_SINGLE_USE }))

    const dialog = within(await screen.findByRole('dialog'))

    expect(getDeleteRequests(fetchMock)).toHaveLength(0)

    fireEvent.click(dialog.getByRole('button', { name: 'Відкликати' }))

    await waitFor(() => expect(section.getAllByRole('listitem')).toHaveLength(1))

    const [request] = getDeleteRequests(fetchMock)

    expect(new URL(request?.url ?? '').pathname).toBe(
      `${INVITES_PATH}/${SINGLE_USE_INVITE.id}`,
    )
    expect(section.queryByRole('button', { name: REVOKE_SINGLE_USE })).toBeNull()
    expect(section.getByText('Гість')).toBeVisible()
  })

  test('keeps the invite when the confirmation is closed', async () => {
    const { fetchMock } = await renderMembersPage('owner')

    const section = await findSection()

    fireEvent.click(await section.findByRole('button', { name: REVOKE_SINGLE_USE }))
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Закрити',
      }),
    )

    expect(getDeleteRequests(fetchMock)).toHaveLength(0)
    expect(section.getAllByRole('listitem')).toHaveLength(2)
  })

  test('shows an alert and keeps the list when a revoke fails', async () => {
    const { fetchMock } = await renderMembersPage('owner')

    const section = await findSection()

    await section.findAllByRole('listitem')
    fetchMock.mockImplementationOnce(() =>
      Promise.resolve(errorResponse(500, 'INTERNAL')),
    )
    fireEvent.click(section.getByRole('button', { name: REVOKE_SINGLE_USE }))
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Відкликати',
      }),
    )

    expect(await section.findByRole('alert')).toHaveTextContent(
      'Не вдалося виконати дію',
    )
    expect(section.getAllByRole('listitem')).toHaveLength(2)
  })

  test('shows a link created in the dialog in the list afterwards', async () => {
    await renderMembersPage('owner', { invites: [] })

    const section = await findSection()

    await section.findByText('Активних запрошень немає')
    fireEvent.click(screen.getByRole('button', { name: 'Запросити' }))
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Створити',
      }),
    )

    expect(await section.findAllByRole('listitem')).toHaveLength(1)
  })
})
