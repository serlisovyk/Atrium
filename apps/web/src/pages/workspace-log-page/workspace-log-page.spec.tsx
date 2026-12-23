import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { holdRequests } from '@shared/testing/hold-requests'
import { buildAuditEvent, stubAuditApi } from '@features/audit/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const PATH = '/workspaces/ada-lab/log'

const AUDIT_PATH = '/api/v1/workspaces/ada-lab/audit'

const LOG_TITLE = 'Журнал'

const ACTOR_ID = '2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02'

const PROJECT_AND_ACCESS_TYPES =
  'project_created,project_renamed,project_archived,project_restored,project_deleted,invite_created,invite_revoked,invite_used,project_guest_added,project_guest_removed'

const ROLE_CHANGE = 'Змінено роль учасника Grace: Учасник → Адміністратор'

type StubOptions = Parameters<typeof stubAuditApi>[0]

async function renderLogPage(
  role: WorkspaceRole = 'owner',
  options: StubOptions = {},
  path = PATH,
) {
  const api = stubAuditApi({ workspace: { ...WORKSPACE, role }, ...options })

  const result = await renderRoute(path)

  return { ...api, ...result }
}

function getRows() {
  return within(screen.getByRole('main')).getAllByRole('listitem')
}

function countAuditRequests(
  fetchMock: ReturnType<typeof stubAuditApi>['fetchMock'],
) {
  return fetchMock.mock.calls.filter(([request]) => {
    return new URL(request.url).pathname === AUDIT_PATH
  }).length
}

function readLastParams(fetchMock: ReturnType<typeof stubAuditApi>['fetchMock']) {
  const urls = fetchMock.mock.calls
    .map(([request]) => new URL(request.url))
    .filter(({ pathname }) => pathname === AUDIT_PATH)

  const last = urls.at(-1)

  if (!last) return

  return Object.fromEntries(last.searchParams)
}

function buildEvents(count: number) {
  return Array.from({ length: count }, (_value, index) => buildAuditEvent(index + 1))
}

describe('WorkspaceLogPage', () => {
  test.each(['owner', 'admin'] as const)(
    'shows a %s the events newest first under one heading',
    async (role) => {
      await renderLogPage(role)

      expect(
        await screen.findByRole('heading', { level: 1, name: LOG_TITLE }),
      ).toBeVisible()
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)

      await screen.findByText(ROLE_CHANGE)

      const rows = getRows()

      expect(rows).toHaveLength(3)
      expect(rows[0]).toHaveTextContent(ROLE_CHANGE)
      expect(rows[1]).toHaveTextContent('Змінено назву простору: «Lab» → «Ada Lab»')
      expect(rows[2]).toHaveTextContent('Створено простір «Ada Lab» (ada-lab)')
    },
  )

  test('shows five placeholder rows while the events load', async () => {
    const { fetchMock } = stubAuditApi()
    const release = holdRequests(fetchMock, AUDIT_PATH)

    await renderRoute(PATH)

    const list = await screen.findByRole('status', { name: 'Завантаження' })

    expect(list.children).toHaveLength(5)
    expect(within(screen.getByRole('main')).queryByRole('listitem')).toBeNull()

    release()

    expect(await screen.findByText(ROLE_CHANGE)).toBeVisible()
    expect(screen.queryByRole('status', { name: 'Завантаження' })).toBeNull()
  })

  test('lets the events slide in when the screen opens', async () => {
    await renderLogPage()

    await screen.findByText(ROLE_CHANGE)

    for (const row of getRows()) {
      expect(row).toHaveAttribute('data-row-motion', 'enter')
    }
  })

  test('shows the events of another page without motion', async () => {
    await renderLogPage('owner', { workspaceEvents: buildEvents(45) })

    await screen.findByText('Сторінка 1 з 3')

    fireEvent.click(screen.getByRole('button', { name: 'Далі' }))

    await screen.findByText('Сторінка 2 з 3')

    await waitFor(() => {
      for (const row of getRows()) expect(row).not.toHaveAttribute('data-row-motion')
    })

    expect(getRows()).toHaveLength(20)
  })

  test('names the actor of an event and dates it', async () => {
    await renderLogPage()

    await screen.findByText(ROLE_CHANGE)

    const [row] = getRows()

    expect(row).toHaveTextContent('Ada')
    expect(row).toHaveTextContent('ada@example.com')
    expect(row?.querySelector('time')).toHaveAttribute(
      'datetime',
      '2026-12-06T11:59:00.000Z',
    )
  })

  test('names an actor that no longer exists', async () => {
    await renderLogPage('owner', {
      workspaceEvents: [buildAuditEvent(1, { actor: null })],
    })

    expect(await screen.findByText('Видалений користувач')).toBeVisible()
    expect(
      screen.getByRole('img', { name: 'Видалений користувач' }),
    ).toHaveAttribute('data-anonymous')
  })

  test.each(['member', 'guest'] as const)(
    'shows a %s the not-found screen and asks for no events',
    async (role) => {
      const { fetchMock } = await renderLogPage(role)

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Сторінку не знайдено',
        }),
      ).toBeVisible()
      expect(countAuditRequests(fetchMock)).toBe(0)
    },
  )

  test('has its link in the sidebar of an owner and an admin only', async () => {
    await renderLogPage('admin')

    await screen.findByText(ROLE_CHANGE)

    expect(
      screen.getByRole('link', { name: LOG_TITLE, hidden: true }),
    ).toHaveAttribute('href', PATH)
  })

  test('has no link in the sidebar of a member', async () => {
    await renderLogPage('member', {}, '/workspaces/ada-lab/members')

    await screen.findByRole('heading', { level: 1, name: 'Учасники' })

    expect(screen.queryByRole('link', { name: LOG_TITLE, hidden: true })).toBeNull()
  })

  test('pages through the events and keeps the page in the address', async () => {
    const { router, fetchMock } = await renderLogPage('owner', {
      workspaceEvents: buildEvents(45),
    })

    await screen.findByText('Сторінка 1 з 3')

    expect(getRows()).toHaveLength(20)

    fireEvent.click(screen.getByRole('button', { name: 'Далі' }))

    await screen.findByText('Сторінка 2 з 3')

    expect(router.state.location.search).toEqual({ page: 2 })
    expect(getRows()).toHaveLength(20)

    fireEvent.click(screen.getByRole('button', { name: 'Назад' }))

    await waitFor(() => expect(router.state.location.search).toEqual({}))

    const pages = fetchMock.mock.calls
      .map(([request]) => new URL(request.url))
      .filter(({ pathname }) => pathname === AUDIT_PATH)
      .map(({ searchParams }) => searchParams.get('page'))

    expect(pages).toContain('2')
  })

  test('opens the page of the address', async () => {
    await renderLogPage(
      'owner',
      { workspaceEvents: buildEvents(45) },
      `${PATH}?page=3`,
    )

    expect(await screen.findByText('Сторінка 3 з 3')).toBeVisible()
    expect(getRows()).toHaveLength(5)
  })

  test('sends the filters of the address with the request', async () => {
    const { fetchMock } = await renderLogPage(
      'owner',
      {},
      `${PATH}?searchTerm=Марта&group=projects,access&actorId=${ACTOR_ID}&from=2026-12-01&to=2026-12-13&page=2`,
    )

    await waitFor(() => expect(readLastParams(fetchMock)).toBeDefined())

    expect(readLastParams(fetchMock)).toEqual({
      page: '2',
      searchTerm: 'Марта',
      type: PROJECT_AND_ACCESS_TYPES,
      actorId: ACTOR_ID,
      from: '2026-12-01',
      to: '2026-12-13',
    })
  })

  test('drops a group of the other log from the request', async () => {
    const { fetchMock } = await renderLogPage('owner', {}, `${PATH}?group=bans`)

    await waitFor(() => expect(readLastParams(fetchMock)).toBeDefined())

    expect(readLastParams(fetchMock)).toEqual({ page: '1' })
  })

  test('goes to the last page when the address is past the end', async () => {
    const { router, fetchMock } = await renderLogPage(
      'owner',
      { workspaceEvents: buildEvents(45) },
      `${PATH}?page=99`,
    )

    expect(await screen.findByText('Сторінка 3 з 3')).toBeVisible()
    expect(router.state.location.search).toEqual({ page: 3 })
    await waitFor(() => expect(getRows()).toHaveLength(5))
    expect(countAuditRequests(fetchMock)).toBe(2)
  })

  test('goes to the first page when the log has no events', async () => {
    const { router } = await renderLogPage(
      'owner',
      { workspaceEvents: [] },
      `${PATH}?page=4`,
    )

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Подій поки немає' }),
    ).toBeVisible()
    await waitFor(() => expect(router.state.location.search).toEqual({}))
  })

  test('keeps the address when the load fails', async () => {
    const { router, fetchMock } = await renderLogPage(
      'owner',
      { isListFailing: true },
      `${PATH}?page=99`,
    )

    expect(await screen.findByText('Не вдалося завантажити журнал')).toBeVisible()
    expect(router.state.location.search).toEqual({ page: 99 })
    expect(countAuditRequests(fetchMock)).toBe(1)
  })

  test('shows an empty state for a log without events', async () => {
    await renderLogPage('owner', { workspaceEvents: [] })

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Подій поки немає' }),
    ).toBeVisible()
    expect(screen.queryByRole('navigation', { name: 'Сторінки' })).toBeNull()
  })

  test('shows the retry alert when the load fails and loads on retry', async () => {
    const { setIsListFailing } = await renderLogPage('owner', {
      isListFailing: true,
    })

    expect(await screen.findByText('Не вдалося завантажити журнал')).toBeVisible()

    setIsListFailing(false)

    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByText(ROLE_CHANGE)).toBeVisible()
  })
})
