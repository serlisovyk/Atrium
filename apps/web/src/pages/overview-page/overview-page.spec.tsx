import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { stubMembersApi } from '@features/invites/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const MEMBERS_PATH = '/api/v1/workspaces/ada-lab/members'

const ROLE_LABELS: Record<WorkspaceRole, string> = {
  owner: 'Власник',
  admin: 'Адміністратор',
  member: 'Учасник',
  guest: 'Гість',
}

async function findMembersSection() {
  await screen.findByRole('img', { name: 'Grace' })

  return within(screen.getByRole('region', { name: 'Учасники' }))
}

describe('OverviewPage', () => {
  test('shows the workspace and its members with their avatars and roles', async () => {
    stubMembersApi()

    await renderRoute('/workspaces/ada-lab')

    const workspace = within(screen.getByRole('region', { name: 'Ada Lab' }))
    const members = await findMembersSection()

    expect(screen.getByRole('heading', { level: 1, name: 'Огляд' })).toBeVisible()
    expect(workspace.getByText('Власник')).toBeVisible()
    expect(members.getAllByRole('listitem')).toHaveLength(5)
    expect(members.getByRole('img', { name: 'Grace' })).toBeVisible()
    expect(members.getByText('grace@example.com')).toBeVisible()
    expect(members.getAllByText(ROLE_LABELS.admin)).toHaveLength(2)
    expect(members.getByText(ROLE_LABELS.member)).toBeVisible()
    expect(members.getByText(ROLE_LABELS.guest)).toBeVisible()
  })

  test.each(['owner', 'admin', 'member', 'guest'] as const)(
    'offers a %s no management action on the overview',
    async (role) => {
      stubMembersApi({ ...WORKSPACE, role })

      await renderRoute('/workspaces/ada-lab')

      const workspace = within(screen.getByRole('region', { name: 'Ada Lab' }))
      const members = await findMembersSection()

      expect(workspace.getByText(ROLE_LABELS[role])).toBeVisible()
      expect(screen.queryByRole('button', { name: /Видалити/ })).toBeNull()
      expect(screen.queryByRole('button', { name: /Змінити роль/ })).toBeNull()
      expect(members.getByRole('link', { name: 'Усі учасники' })).toHaveAttribute(
        'href',
        '/workspaces/ada-lab/members',
      )
    },
  )

  test('shows a spinner while the members load', async () => {
    stubMembersApi()

    await renderRoute('/workspaces/ada-lab')

    expect(screen.getByRole('status', { name: 'Завантаження' })).toBeVisible()
    expect(await screen.findByRole('img', { name: 'Grace' })).toBeVisible()
    expect(screen.queryByRole('status', { name: 'Завантаження' })).toBeNull()
  })

  test('shows an alert with a retry when the members fail to load', async () => {
    const { fetchMock, setIsListFailing } = stubMembersApi()

    setIsListFailing(true)

    await renderRoute('/workspaces/ada-lab')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося завантажити учасників',
    )

    setIsListFailing(false)

    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByRole('img', { name: 'Grace' })).toBeVisible()
    await waitFor(() => {
      expect(countRequests(fetchMock, MEMBERS_PATH)).toBeGreaterThan(1)
    })
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
