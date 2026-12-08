import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { AuditEvent, Invite, Member, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import {
  answerWorkspaceAudit,
  buildAuditEvent,
  WORKSPACE_EVENTS,
} from '@features/audit/testing'
import { MEMBERS, REGULAR_MEMBER } from '@features/members/testing'
import { INVITES, stubMembersApi } from '@features/invites/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const MEMBERS_PATH = '/api/v1/workspaces/ada-lab/members'

const AUDIT_PATH = '/api/v1/workspaces/ada-lab/audit'

const INVITES_PATH = '/api/v1/workspaces/ada-lab/invites'

const MANAGER_ROLES = ['owner', 'admin'] as const

const OTHER_ROLES = ['member', 'guest'] as const

interface OverviewApiOptions {
  members?: readonly Member[]
  events?: readonly AuditEvent[]
  invites?: readonly Invite[]
}

function stubOverviewApi(workspace = WORKSPACE, options: OverviewApiOptions = {}) {
  const { members = MEMBERS, events = WORKSPACE_EVENTS, invites = [] } = options

  const membersApi = stubMembersApi(workspace, members, invites)

  const fetchMock = stubFetchHandler((request) => {
    return answerWorkspaceAudit(request, events) ?? membersApi.fetchMock(request)
  })

  return { ...membersApi, fetchMock }
}

function buildMembers(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    ...REGULAR_MEMBER,
    userId: `5d4a3f7a-9e3b-4d4c-8a3e-00000000000${index}`,
    name: `Member ${index}`,
    email: `member${index}@example.com`,
  }))
}

function buildEvents(count: number) {
  return Array.from({ length: count }, (_, index) => buildAuditEvent(index + 1))
}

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
    stubOverviewApi()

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
      stubOverviewApi({ ...WORKSPACE, role })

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

  test.each([
    ['Учасники', 3],
    ['Останні події', 3],
    ['Запрошення', 1],
  ])(
    'shows the %s block with %i placeholder rows while it loads',
    async (name, rows) => {
      const { fetchMock } = stubOverviewApi()
      const release = holdRequests(fetchMock, MEMBERS_PATH, AUDIT_PATH, INVITES_PATH)

      await renderRoute('/workspaces/ada-lab')

      const section = within(screen.getByRole('region', { name }))
      const list = section.getByRole('status', { name: 'Завантаження' })

      expect(list.children).toHaveLength(rows)
      expect(section.queryByRole('listitem')).toBeNull()

      release()

      await waitFor(() => {
        expect(section.queryByRole('status', { name: 'Завантаження' })).toBeNull()
      })
    },
  )

  test('shows the members and the recent events without motion', async () => {
    stubOverviewApi()

    await renderRoute('/workspaces/ada-lab')

    await findMembersSection()
    await screen.findByText('Створено простір «Ada Lab» (ada-lab)')

    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(5)
    expect(document.querySelector('[data-row-motion]')).toBeNull()
  })

  test('shows an alert with a retry when the members fail to load', async () => {
    const { fetchMock, setIsListFailing } = stubOverviewApi()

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
  test('shows five members at most with their total and a link to all', async () => {
    const members = [...MEMBERS, ...buildMembers(2)]

    stubOverviewApi(WORKSPACE, { members })

    await renderRoute('/workspaces/ada-lab')

    const section = await findMembersSection()

    expect(section.getAllByRole('listitem')).toHaveLength(5)
    expect(section.queryByText('Member 1')).toBeNull()
    expect(section.getByText('Учасників: 7')).toBeVisible()
    expect(section.getByRole('link', { name: 'Усі учасники' })).toHaveAttribute(
      'href',
      '/workspaces/ada-lab/members',
    )
  })

  test('shows an empty state when the workspace has no members', async () => {
    stubOverviewApi(WORKSPACE, { members: [] })

    await renderRoute('/workspaces/ada-lab')

    const section = within(await screen.findByRole('region', { name: 'Учасники' }))

    expect(await section.findByText('Учасників немає')).toBeVisible()
    expect(section.queryByRole('listitem')).toBeNull()
  })

  test.each(MANAGER_ROLES)(
    'shows a %s the five latest events with a link to the log',
    async (role) => {
      stubOverviewApi({ ...WORKSPACE, role }, { events: buildEvents(7) })

      await renderRoute('/workspaces/ada-lab')

      const section = within(
        await screen.findByRole('region', { name: 'Останні події' }),
      )

      expect(await section.findAllByRole('listitem')).toHaveLength(5)
      expect(
        section.getAllByText('Створено простір «Ada Lab» (ada-lab)'),
      ).toHaveLength(5)
      expect(section.getByRole('link', { name: 'Весь журнал' })).toHaveAttribute(
        'href',
        '/workspaces/ada-lab/log',
      )
    },
  )

  test('asks the log for one page of five events', async () => {
    const { fetchMock } = stubOverviewApi(WORKSPACE, { events: buildEvents(7) })

    await renderRoute('/workspaces/ada-lab')

    await screen.findAllByText('Створено простір «Ada Lab» (ada-lab)')

    const auditRequest = fetchMock.mock.calls
      .map(([request]) => new URL(request.url))
      .find(({ pathname }) => pathname === AUDIT_PATH)

    expect(auditRequest?.searchParams.get('pageSize')).toBe('5')
  })

  test.each(OTHER_ROLES)(
    'hides the events from a %s and does not ask for them',
    async (role) => {
      const { fetchMock } = stubOverviewApi({ ...WORKSPACE, role })

      await renderRoute('/workspaces/ada-lab')
      await findMembersSection()

      expect(screen.queryByRole('region', { name: 'Останні події' })).toBeNull()
      expect(countRequests(fetchMock, AUDIT_PATH)).toBe(0)
    },
  )

  test('shows an empty state when the log has no events', async () => {
    stubOverviewApi(WORKSPACE, { events: [] })

    await renderRoute('/workspaces/ada-lab')

    const section = within(
      await screen.findByRole('region', { name: 'Останні події' }),
    )

    expect(await section.findByText('Подій поки немає')).toBeVisible()
  })

  test('shows the number of active invites to a manager, with a link to the members', async () => {
    stubOverviewApi(WORKSPACE, { invites: INVITES })

    await renderRoute('/workspaces/ada-lab')

    const section = within(await screen.findByRole('region', { name: 'Запрошення' }))

    expect(await section.findByText('Активних посилань: 2')).toBeVisible()
    expect(
      section.getByRole('link', { name: 'Керувати запрошеннями' }),
    ).toHaveAttribute('href', '/workspaces/ada-lab/members')
  })

  test('shows an empty state when there are no active invites', async () => {
    stubOverviewApi(WORKSPACE, { invites: [] })

    await renderRoute('/workspaces/ada-lab')

    const section = within(await screen.findByRole('region', { name: 'Запрошення' }))

    expect(await section.findByText('Активних запрошень немає')).toBeVisible()
  })

  test.each(OTHER_ROLES)(
    'hides the invites from a %s and does not ask for them',
    async (role) => {
      const { fetchMock } = stubOverviewApi({ ...WORKSPACE, role })

      await renderRoute('/workspaces/ada-lab')
      await findMembersSection()

      expect(screen.queryByRole('region', { name: 'Запрошення' })).toBeNull()
      expect(countRequests(fetchMock, INVITES_PATH)).toBe(0)
    },
  )
})
