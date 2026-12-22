import {
  fireEvent,
  screen,
  waitFor,
  within,
  type BoundFunctions,
  type queries,
} from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import type {
  AuditEvent,
  Invite,
  Member,
  Project,
  Task,
  WorkspaceRole,
} from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { useToastStore } from '@shared/toast'
import {
  answerWorkspaceAudit,
  buildAuditEvent,
  WORKSPACE_EVENTS,
} from '@features/audit/testing'
import { MEMBERS, OWNER_MEMBER, REGULAR_MEMBER } from '@features/members/testing'
import { INVITES, stubMembersApi } from '@features/invites/testing'
import { PROJECT, SECOND_PROJECT } from '@features/projects/testing'
import { FOOTER_TASK, stubTasksApi } from '@features/tasks/testing'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { ICON_URL, WORKSPACE } from '@features/workspaces/testing'

const MEMBERS_PATH = '/api/v1/workspaces/ada-lab/members'

const AUDIT_PATH = '/api/v1/workspaces/ada-lab/audit'

const INVITES_PATH = '/api/v1/workspaces/ada-lab/invites'

const PROJECTS_PATH = '/api/v1/workspaces/ada-lab/projects'

const TASKS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks'

const SAMPLE_PATH = '/api/v1/workspaces/ada-lab/projects/sample'

const PROJECTS_PATH_PATTERN = /^\/api\/v1\/workspaces\/[^/]+\/projects(\/|$)/

const MANAGER_ROLES = ['owner', 'admin'] as const

const OTHER_ROLES = ['member', 'guest'] as const

interface OverviewApiOptions {
  members?: readonly Member[]
  events?: readonly AuditEvent[]
  invites?: readonly Invite[]
  projects?: readonly Project[]
  tasks?: readonly Task[]
}

function stubOverviewApi(workspace = WORKSPACE, options: OverviewApiOptions = {}) {
  const {
    members = MEMBERS,
    events = WORKSPACE_EVENTS,
    invites = [],
    projects = [PROJECT],
    tasks = [FOOTER_TASK],
  } = options

  const membersApi = stubMembersApi(workspace, members, invites)

  const tasksApi = stubTasksApi(workspace, projects, { tasks, members })

  const fetchMock = stubFetchHandler((request) => {
    if (PROJECTS_PATH_PATTERN.test(new URL(request.url).pathname)) {
      return tasksApi.fetchMock(request)
    }

    return answerWorkspaceAudit(request, events) ?? membersApi.fetchMock(request)
  })

  return { ...membersApi, ...tasksApi, fetchMock }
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

  test('shows the icon of the workspace beside its name', async () => {
    stubOverviewApi({ ...WORKSPACE, iconUrl: ICON_URL })

    await renderRoute('/workspaces/ada-lab')

    const workspace = screen.getByRole('region', { name: 'Ada Lab' })

    expect(workspace.querySelector('[role="img"] img')).toHaveAttribute(
      'src',
      ICON_URL,
    )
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

const FIRST_STEPS = 'Перші кроки'

const SAMPLE_BUTTON = { name: 'Створити приклад проєкту' }

const ALONE = { members: [OWNER_MEMBER], projects: [], tasks: [] }

const ALONE_IN_PROJECT = { ...ALONE, projects: [PROJECT] }

async function findAloneLoaded() {
  await screen.findByText('Учасників: 1')
}

function readSteps(card: BoundFunctions<typeof queries>) {
  return card.getAllByRole('listitem').map((item) => {
    const link = within(item).getByRole('link')

    return [link.textContent, item.textContent.includes('виконано')]
  })
}

describe('OverviewPage first steps', () => {
  afterEach(() => useToastStore.getState().close())

  test('shows three open steps, each a link to its place, in an empty workspace', async () => {
    stubOverviewApi(WORKSPACE, ALONE)

    await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    expect(readSteps(card)).toEqual([
      ['Створити проєкт', false],
      ['Створити задачу', false],
      ['Запросити учасника', false],
    ])
    expect(card.getByRole('link', { name: 'Створити проєкт' })).toHaveAttribute(
      'href',
      '/workspaces/ada-lab/projects',
    )
    expect(card.getByRole('link', { name: 'Створити задачу' })).toHaveAttribute(
      'href',
      '/workspaces/ada-lab/projects',
    )
    expect(card.getByRole('link', { name: 'Запросити учасника' })).toHaveAttribute(
      'href',
      '/workspaces/ada-lab/members',
    )
  })

  test('ticks the project step and points the task step at the project', async () => {
    stubOverviewApi(WORKSPACE, { ...ALONE, projects: [PROJECT] })

    await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    expect(readSteps(card)).toEqual([
      ['Створити проєкт', true],
      ['Створити задачу', false],
      ['Запросити учасника', false],
    ])
    expect(card.getByRole('link', { name: 'Створити задачу' })).toHaveAttribute(
      'href',
      '/workspaces/ada-lab/projects/WEB',
    )
  })

  test('counts an archived project as created', async () => {
    stubOverviewApi(WORKSPACE, {
      ...ALONE,
      projects: [{ ...PROJECT, archivedAt: '2026-12-10T10:00:00.000Z' }],
    })

    await renderRoute('/workspaces/ada-lab')

    expect(
      readSteps(within(await screen.findByRole('region', { name: FIRST_STEPS })))[0],
    ).toEqual(['Створити проєкт', true])
  })

  test('ticks the task step when a project has a task', async () => {
    stubOverviewApi(WORKSPACE, {
      ...ALONE,
      projects: [PROJECT],
      tasks: [FOOTER_TASK],
    })

    await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    expect(readSteps(card)).toEqual([
      ['Створити проєкт', true],
      ['Створити задачу', true],
      ['Запросити учасника', false],
    ])
  })

  test('ticks the task step when only a later project has a task', async () => {
    stubOverviewApi(WORKSPACE, {
      ...ALONE,
      projects: [PROJECT, SECOND_PROJECT],
      tasks: [{ ...FOOTER_TASK, key: 'MOB-1' }],
    })

    await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    expect(readSteps(card)[1]).toEqual(['Створити задачу', true])
  })

  test('keeps the task step open while every project has no task', async () => {
    stubOverviewApi(WORKSPACE, {
      ...ALONE,
      projects: [PROJECT, SECOND_PROJECT],
      tasks: [],
    })

    await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    expect(readSteps(card)[1]).toEqual(['Створити задачу', false])
  })

  test('asks for no task list to tick the task step', async () => {
    const { fetchMock } = stubOverviewApi(WORKSPACE, {
      ...ALONE,
      projects: [PROJECT],
      tasks: [FOOTER_TASK],
    })

    await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    expect(readSteps(card)[1]).toEqual(['Створити задачу', true])
    expect(countRequests(fetchMock, TASKS_PATH)).toBe(0)
  })

  test('ticks the invite step when another member exists', async () => {
    stubOverviewApi(WORKSPACE, {
      members: [OWNER_MEMBER, REGULAR_MEMBER],
      projects: [],
      tasks: [],
    })

    await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    expect(readSteps(card)[2]).toEqual(['Запросити учасника', true])
  })

  test('ticks the invite step when an invite is waiting', async () => {
    stubOverviewApi(WORKSPACE, { ...ALONE, invites: INVITES })

    await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    expect(readSteps(card)[2]).toEqual(['Запросити учасника', true])
  })

  test('shows no card once every step is done', async () => {
    stubOverviewApi()

    await renderRoute('/workspaces/ada-lab')
    await findMembersSection()

    await waitFor(() => {
      expect(screen.queryByRole('region', { name: FIRST_STEPS })).toBeNull()
    })
  })

  test('shows nothing while the data loads', async () => {
    const { fetchMock } = stubOverviewApi(WORKSPACE, ALONE)
    const release = holdRequests(fetchMock, PROJECTS_PATH)

    await renderRoute('/workspaces/ada-lab')
    await findAloneLoaded()

    expect(screen.queryByRole('region', { name: FIRST_STEPS })).toBeNull()

    release()

    expect(await screen.findByRole('region', { name: FIRST_STEPS })).toBeVisible()
  })

  test('shows nothing when the projects fail to load', async () => {
    const { failProjects } = stubOverviewApi(WORKSPACE, ALONE_IN_PROJECT)

    failProjects(true)

    const { queryClient } = await renderRoute('/workspaces/ada-lab')

    await findAloneLoaded()
    await waitFor(() => expect(queryClient.isFetching()).toBe(0))

    expect(screen.queryByRole('region', { name: FIRST_STEPS })).toBeNull()
  })

  test('shows a guest no card and asks for no tasks', async () => {
    const { fetchMock } = stubOverviewApi(
      { ...WORKSPACE, role: 'guest' },
      ALONE_IN_PROJECT,
    )

    await renderRoute('/workspaces/ada-lab')
    await findAloneLoaded()

    expect(screen.queryByRole('region', { name: FIRST_STEPS })).toBeNull()
    expect(countRequests(fetchMock, TASKS_PATH)).toBe(0)
  })

  test.each(MANAGER_ROLES)('offers a %s the sample project button', async (role) => {
    stubOverviewApi({ ...WORKSPACE, role }, ALONE)

    await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    expect(card.getByRole('button', SAMPLE_BUTTON)).toBeVisible()
  })

  test('offers a member the card without the sample project button', async () => {
    const { fetchMock } = stubOverviewApi(
      { ...WORKSPACE, role: 'member' },
      { ...ALONE, members: [REGULAR_MEMBER] },
    )

    await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    expect(card.getByRole('button', { name: 'Приховати' })).toBeVisible()
    expect(card.queryByRole('button', SAMPLE_BUTTON)).toBeNull()
    expect(countRequests(fetchMock, INVITES_PATH)).toBe(0)
  })

  test('creates the sample project and opens its board', async () => {
    stubOverviewApi(WORKSPACE, ALONE)

    const { router } = await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    fireEvent.click(card.getByRole('button', SAMPLE_BUTTON))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        '/workspaces/ada-lab/projects/DEMO',
      )
    })
  })

  test('disables the sample project button while it is being created', async () => {
    const { fetchMock } = stubOverviewApi(WORKSPACE, ALONE)
    const release = holdRequests(fetchMock, SAMPLE_PATH)

    await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    fireEvent.click(card.getByRole('button', SAMPLE_BUTTON))

    await waitFor(() =>
      expect(card.getByRole('button', SAMPLE_BUTTON)).toBeDisabled(),
    )

    release()
  })

  test('says the sample keys are taken and stays on the overview', async () => {
    const { failSample } = stubOverviewApi(WORKSPACE, ALONE)

    failSample('SAMPLE_KEYS_EXHAUSTED')

    const { router } = await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    fireEvent.click(card.getByRole('button', SAMPLE_BUTTON))

    await waitFor(() => {
      expect(useToastStore.getState().message).toBe(
        'Усі ключі прикладу вже зайняті. Видаліть один із прикладів і спробуйте ще раз.',
      )
    })
    expect(router.state.location.pathname).toBe('/workspaces/ada-lab')
  })

  test('says the sample project could not be created on any other failure', async () => {
    const { failSample } = stubOverviewApi(WORKSPACE, ALONE)

    failSample('INTERNAL')

    await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    fireEvent.click(card.getByRole('button', SAMPLE_BUTTON))

    await waitFor(() => {
      expect(useToastStore.getState().message).toBe(
        'Не вдалося створити приклад проєкту. Спробуйте ще раз.',
      )
    })
  })

  test('hides the card for good and then asks for no data', async () => {
    const { fetchMock } = stubOverviewApi(WORKSPACE, ALONE_IN_PROJECT)

    const { unmount } = await renderRoute('/workspaces/ada-lab')

    const card = within(await screen.findByRole('region', { name: FIRST_STEPS }))

    fireEvent.click(card.getByRole('button', { name: 'Приховати' }))

    expect(screen.queryByRole('region', { name: FIRST_STEPS })).toBeNull()
    expect(
      localStorage.getItem(
        `atrium.onboarding.${AUTH_RESPONSE.user.id}.${WORKSPACE.id}`,
      ),
    ).toBe('hidden')

    unmount()
    fetchMock.mockClear()

    await renderRoute('/workspaces/ada-lab')
    await findAloneLoaded()

    expect(screen.queryByRole('region', { name: FIRST_STEPS })).toBeNull()
    expect(countRequests(fetchMock, TASKS_PATH)).toBe(0)
  })
})
