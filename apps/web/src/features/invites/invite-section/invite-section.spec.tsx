import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import {
  INVITES,
  SINGLE_USE_INVITE,
  UNLIMITED_INVITE,
} from '@shared/testing/invite.fixture'
import { MEMBERS } from '@shared/testing/member.fixture'
import { stubMembersApi } from '@shared/testing/stub-members-api'
import { WORKSPACE } from '@shared/testing/workspace.fixture'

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
    path = '/w/ada-lab/members',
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

  test.each(['member', 'guest'] as const)(
    'is not shown to a %s and asks the API for nothing',
    async (role) => {
      const { fetchMock } = await renderMembersPage(role)

      expect(screen.queryByRole('region', { name: SECTION_NAME })).toBeNull()
      expect(countRequests(fetchMock, INVITES_PATH)).toBe(0)
    },
  )

  test('is not on the overview', async () => {
    await renderMembersPage('owner', { path: '/w/ada-lab' })

    expect(screen.queryByRole('region', { name: SECTION_NAME })).toBeNull()
  })

  test('says there are no active invites when the list is empty', async () => {
    await renderMembersPage('owner', { invites: [] })

    const section = await findSection()

    expect(await section.findByText('Активних запрошень немає')).toBeVisible()
    expect(section.queryByRole('listitem')).toBeNull()
  })

  test('shows a spinner while the invites load', async () => {
    const api = stubMembersApi(WORKSPACE, MEMBERS, INVITES)
    const answer = api.fetchMock.getMockImplementation()
    let openGate: () => void = () => undefined
    const gate = new Promise<void>((resolve) => {
      openGate = resolve
    })

    api.fetchMock.mockImplementation(async (request) => {
      if (new URL(request.url).pathname === INVITES_PATH) await gate

      return answer?.(request) ?? new Response(null, { status: 500 })
    })
    await renderRoute('/w/ada-lab/members')

    const section = await findSection()

    expect(section.getByRole('status', { name: 'Завантаження' })).toBeVisible()

    openGate()

    await section.findAllByRole('listitem')
    expect(section.queryByRole('status', { name: 'Завантаження' })).toBeNull()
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

    await waitFor(() => {
      expect(section.getAllByRole('listitem')).toHaveLength(1)
    })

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
