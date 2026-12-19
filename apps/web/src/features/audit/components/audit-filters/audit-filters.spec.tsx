import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { AuditEvent } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { pickDate } from '@shared/testing/pick-date'
import { ADMIN_MEMBER } from '@features/members/testing'
import { ADA, buildAuditEvent, GRACE, stubAuditApi } from '../../testing'

const LOG_PATH = '/workspaces/ada-lab/log'

const ADMIN_PATH = '/admin/audit'

const WORKSPACE_AUDIT_PATH = '/api/v1/workspaces/ada-lab/audit'

const ADMIN_AUDIT_PATH = '/api/v1/admin/audit'

const FILTERS_BUTTON = { name: /^Фільтри/ }

const RESET = { name: 'Скинути фільтри' }

const CHIP_LIST = { name: 'Активні фільтри' }

const PROJECT_TYPES =
  'project_created,project_renamed,project_archived,project_restored,project_deleted'

const WORKSPACE_EVENTS: readonly AuditEvent[] = [
  buildAuditEvent(1, {
    type: 'project_created',
    actor: ADA,
    details: { name: 'Alpha' },
    createdAt: '2026-12-10T10:00:00.000Z',
  }),
  buildAuditEvent(2, {
    type: 'member_role_changed',
    actor: GRACE,
    target: ADA,
    details: { from: 'member', to: 'admin' },
    createdAt: '2026-12-08T10:00:00.000Z',
  }),
  buildAuditEvent(3, {
    type: 'project_deleted',
    actor: GRACE,
    details: { name: 'Beta' },
    createdAt: '2026-12-05T10:00:00.000Z',
  }),
  buildAuditEvent(4, {
    type: 'invite_created',
    actor: ADA,
    details: { role: 'member' },
    createdAt: '2026-12-01T10:00:00.000Z',
  }),
]

const ACCOUNT_EVENTS: readonly AuditEvent[] = [
  buildAuditEvent(1, {
    type: 'account_banned',
    actor: ADA,
    target: GRACE,
    reason: 'Spam',
    details: null,
  }),
  buildAuditEvent(2, {
    type: 'password_changed',
    actor: GRACE,
    target: GRACE,
    details: null,
  }),
]

type FetchMock = ReturnType<typeof stubAuditApi>['fetchMock']

function lastParams(fetchMock: FetchMock, auditPath: string) {
  return fetchMock.mock.calls
    .map(([request]) => new URL(request.url))
    .filter(({ pathname }) => pathname === auditPath)
    .map(({ searchParams }) => Object.fromEntries(searchParams))
    .at(-1)
}

function getEventRows() {
  return screen
    .getAllByRole('listitem')
    .filter((row) => row.querySelector('time') !== null)
}

async function renderLog(path = LOG_PATH, events = WORKSPACE_EVENTS) {
  const api = stubAuditApi({ workspaceEvents: events })

  const rendered = await renderRoute(path)

  await screen.findByRole('searchbox', { name: 'Пошук' })

  return { ...api, ...rendered }
}

async function renderAdmin(path = ADMIN_PATH) {
  const api = stubAuditApi({ accountEvents: ACCOUNT_EVENTS })

  const rendered = await renderRoute(path, { isServerAdmin: true })

  await screen.findByRole('searchbox', { name: 'Пошук' })

  return { ...api, ...rendered }
}

function openFilters() {
  fireEvent.click(screen.getByRole('button', FILTERS_BUTTON))
}

async function choose(field: string, option: string) {
  fireEvent.click(screen.getByRole('combobox', { name: field }))
  fireEvent.click(await screen.findByRole('option', { name: option }))
}

function pickDay(label: string, day: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${label} `) }))

  const calendar = screen.getByRole('dialog', { name: label, hidden: true })

  fireEvent.click(
    within(calendar).getByRole('button', { name: new RegExp(`, ${day} `) }),
  )
}

describe('AuditFilters in the workspace log', () => {
  test('has the search and the filters button over the list, with no chip', async () => {
    await renderLog()

    await screen.findAllByText(/Створено проєкт/)

    expect(screen.getByRole('searchbox', { name: 'Пошук' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Фільтри' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(screen.queryByRole('list', CHIP_LIST)).toBeNull()
    expect(screen.queryByRole('button', RESET)).toBeNull()
    expect(getEventRows()).toHaveLength(4)
  })

  test('opens a popover with the type, the author and the two days', async () => {
    await renderLog()

    openFilters()

    expect(screen.getByRole('combobox', { name: 'Тип події' })).toBeVisible()
    expect(screen.getByRole('combobox', { name: 'Автор' })).toBeVisible()
    expect(screen.getByRole('button', { name: /^З / })).toBeVisible()
    expect(screen.getByRole('button', { name: /^По / })).toBeVisible()
  })

  test('offers the groups of the events by their object, not the single types', async () => {
    await renderLog()

    openFilters()
    fireEvent.click(screen.getByRole('combobox', { name: 'Тип події' }))
    await screen.findByRole('option', { name: 'Проєкти' })

    expect(
      within(screen.getByRole('listbox'))
        .getAllByRole('option')
        .map((option) => option.getAttribute('aria-label')),
    ).toEqual(['Проєкти', 'Учасники', 'Доступ', 'Простір'])
  })

  test('searches 300 ms after the last keystroke and shows the events found', async () => {
    const { router, fetchMock } = await renderLog()

    await screen.findAllByText(/Створено проєкт/)

    const searchbox = screen.getByRole('searchbox', { name: 'Пошук' })

    fireEvent.change(searchbox, { target: { value: 'Gra' } })
    fireEvent.change(searchbox, { target: { value: 'Grace' } })

    expect(router.state.location.search).toEqual({})

    await waitFor(() =>
      expect(router.state.location.search).toEqual({ searchTerm: 'Grace' }),
    )
    await waitFor(() => expect(getEventRows()).toHaveLength(2))

    expect(lastParams(fetchMock, WORKSPACE_AUDIT_PATH)).toEqual({
      page: '1',
      searchTerm: 'Grace',
    })
    expect(screen.queryByRole('list', CHIP_LIST)).toBeNull()
    expect(screen.queryByRole('button', { name: /^Фільтри \d/ })).toBeNull()
  })

  test('filters by the group, with a chip and the count', async () => {
    const { router, fetchMock } = await renderLog()

    openFilters()
    await choose('Тип події', 'Проєкти')

    await waitFor(() =>
      expect(router.state.location.search).toEqual({ group: 'projects' }),
    )
    await waitFor(() => expect(getEventRows()).toHaveLength(2))

    expect(lastParams(fetchMock, WORKSPACE_AUDIT_PATH)).toEqual({
      page: '1',
      type: PROJECT_TYPES,
    })
    expect(
      within(screen.getByRole('list', CHIP_LIST)).getByText('Тип події: Проєкти'),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Фільтри 1' })).toBeVisible()
  })

  test('shows at most two group names in the chip', async () => {
    await renderLog(`${LOG_PATH}?group=projects,members,access`)

    expect(await screen.findByText('Тип події: Проєкти, Учасники +1')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Фільтри 1' })).toBeVisible()
  })

  test('filters by the author, a choice from the members', async () => {
    const { router, fetchMock } = await renderLog()

    openFilters()

    const select = screen.getByRole('combobox', { name: 'Автор' })

    await waitFor(() =>
      expect(within(select).getAllByRole('option')).toHaveLength(6),
    )

    expect(
      within(select)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Будь-хто', 'Ada', 'Grace', 'Alan', 'Linus', 'Margaret'])

    fireEvent.change(select, { target: { value: ADMIN_MEMBER.userId } })

    await waitFor(() =>
      expect(router.state.location.search).toEqual({ actorId: ADMIN_MEMBER.userId }),
    )
    await waitFor(() => expect(getEventRows()).toHaveLength(2))

    expect(lastParams(fetchMock, WORKSPACE_AUDIT_PATH)).toEqual({
      page: '1',
      actorId: ADMIN_MEMBER.userId,
    })
    expect(screen.getByText('Автор: Grace')).toBeVisible()

    fireEvent.change(select, { target: { value: '' } })

    await waitFor(() => expect(router.state.location.search).toEqual({}))
  })

  test('filters by a period, one chip for both days', async () => {
    const { router, fetchMock } = await renderLog(`${LOG_PATH}?from=2026-12-05`)

    await screen.findByText('Період: від 5 груд. 2026 р.')

    openFilters()
    pickDay('По', '8 грудня')

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        from: '2026-12-05',
        to: '2026-12-08',
      }),
    )
    await waitFor(() => expect(getEventRows()).toHaveLength(2))

    expect(lastParams(fetchMock, WORKSPACE_AUDIT_PATH)).toEqual({
      page: '1',
      from: '2026-12-05',
      to: '2026-12-08',
    })
    expect(
      screen.getByText('Період: 5 груд. 2026 р. – 8 груд. 2026 р.'),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Фільтри 1' })).toBeVisible()
  })

  test('has a chip for an end day alone', async () => {
    await renderLog(`${LOG_PATH}?to=2026-12-08`)

    expect(await screen.findByText('Період: до 8 груд. 2026 р.')).toBeVisible()
  })

  test('removes both days with the cross of the period chip', async () => {
    const { router } = await renderLog(`${LOG_PATH}?from=2026-12-05&to=2026-12-08`)

    fireEvent.click(
      await screen.findByRole('button', { name: 'Зняти фільтр: Період' }),
    )

    await waitFor(() => expect(router.state.location.search).toEqual({}))
    await waitFor(() => expect(getEventRows()).toHaveLength(4))
  })

  test('moves the end day when the start day is picked after it', async () => {
    const { router } = await renderLog(`${LOG_PATH}?from=2026-12-01&to=2026-12-05`)

    await screen.findByText(/^Період/)
    openFilters()
    pickDay('З', '8 грудня')

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        from: '2026-12-08',
        to: '2026-12-08',
      }),
    )
  })

  test('moves the start day when the end day is picked before it', async () => {
    const { router } = await renderLog(`${LOG_PATH}?from=2026-12-05&to=2026-12-08`)

    await screen.findByText(/^Період/)
    openFilters()
    pickDay('По', '3 грудня')

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        from: '2026-12-03',
        to: '2026-12-03',
      }),
    )
  })

  test('picks a day with the quick action', async () => {
    const { router } = await renderLog()

    openFilters()
    pickDate('З', 'Сьогодні')

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        from: new Date().toISOString().slice(0, 10),
      }),
    )
  })

  test('goes back to the first page when a filter changes', async () => {
    const events = Array.from({ length: 45 }, (_value, index) =>
      buildAuditEvent(index + 1, { type: 'project_created' }),
    )

    const { router } = await renderLog(`${LOG_PATH}?page=2`, events)

    await screen.findByText('Сторінка 2 з 3')
    openFilters()
    await choose('Тип події', 'Проєкти')

    await waitFor(() =>
      expect(router.state.location.search).toEqual({ group: 'projects' }),
    )
    await screen.findByText('Сторінка 1 з 3')
  })

  test('draws the chips and the count from the address and shows the same list', async () => {
    const { fetchMock } = await renderLog(
      `${LOG_PATH}?searchTerm=Alpha&group=projects&actorId=${ADA.id}&from=2026-12-01&to=2026-12-13`,
    )

    expect(await screen.findByText('Тип події: Проєкти')).toBeVisible()
    expect(screen.getByText('Автор: Ada')).toBeVisible()
    expect(
      screen.getByText('Період: 1 груд. 2026 р. – 13 груд. 2026 р.'),
    ).toBeVisible()
    expect(screen.getByRole('searchbox', { name: 'Пошук' })).toHaveValue('Alpha')
    expect(screen.getByRole('button', { name: 'Фільтри 3' })).toBeVisible()
    expect(lastParams(fetchMock, WORKSPACE_AUDIT_PATH)).toEqual({
      page: '1',
      searchTerm: 'Alpha',
      type: PROJECT_TYPES,
      actorId: ADA.id,
      from: '2026-12-01',
      to: '2026-12-13',
    })
    await waitFor(() => expect(getEventRows()).toHaveLength(1))
  })

  test('shows no chip for an author that is not a member, but still filters', async () => {
    const { fetchMock } = await renderLog(
      `${LOG_PATH}?actorId=a0000000-0000-4000-8000-0000000000ff`,
    )

    expect(await screen.findByText('Нічого не знайдено')).toBeVisible()
    expect(screen.queryByRole('list', CHIP_LIST)).toBeNull()
    expect(lastParams(fetchMock, WORKSPACE_AUDIT_PATH)).toMatchObject({
      actorId: 'a0000000-0000-4000-8000-0000000000ff',
    })
  })

  test('shows the nothing-found state with a reset, and the reset brings the list back', async () => {
    const { router } = await renderLog(`${LOG_PATH}?searchTerm=nobody&group=access`)

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Нічого не знайдено' }),
    ).toBeVisible()
    expect(screen.getByText('Змініть або скиньте фільтри')).toBeVisible()
    expect(screen.queryByText('Подій поки немає')).toBeNull()
    expect(screen.queryByRole('navigation', { name: 'Сторінки' })).toBeNull()

    const emptyState = screen
      .getByRole('heading', { level: 2, name: 'Нічого не знайдено' })
      .closest('div')

    fireEvent.click(within(emptyState ?? document.body).getByRole('button', RESET))

    await waitFor(() => expect(router.state.location.search).toEqual({}))
    await waitFor(() => expect(getEventRows()).toHaveLength(4))
    expect(screen.getByRole('searchbox', { name: 'Пошук' })).toHaveValue('')
  })

  test('resets every filter and the search with the reset of the chip row', async () => {
    const { router } = await renderLog(
      `${LOG_PATH}?searchTerm=Alpha&group=projects&from=2026-12-01&page=1`,
    )

    await screen.findByText('Тип події: Проєкти')

    fireEvent.click(screen.getAllByRole('button', RESET)[0] ?? document.body)

    await waitFor(() => expect(router.state.location.search).toEqual({}))
    expect(screen.getByRole('searchbox', { name: 'Пошук' })).toHaveValue('')
    expect(screen.queryByRole('list', CHIP_LIST)).toBeNull()
    await waitFor(() => expect(getEventRows()).toHaveLength(4))
  })

  test('keeps the popover open when Escape only closes the calendar', async () => {
    await renderLog()

    openFilters()
    fireEvent.click(screen.getByRole('button', { name: /^З / }))

    fireEvent.keyDown(screen.getByRole('button', { name: /^Попередній місяць/ }), {
      key: 'Escape',
    })

    expect(screen.getByRole('button', FILTERS_BUTTON)).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })

  test('closes the popover with Escape and returns the focus to the button', async () => {
    await renderLog()

    openFilters()

    fireEvent.keyDown(screen.getByRole('region', { name: 'Фільтри' }), {
      key: 'Escape',
    })

    const button = screen.getByRole('button', FILTERS_BUTTON)

    await waitFor(() => expect(button).toHaveAttribute('aria-expanded', 'false'))
    expect(button).toHaveFocus()
  })

  test('shows the retry alert, not the nothing-found state, when a filtered load fails', async () => {
    stubAuditApi({ isListFailing: true })

    await renderRoute(`${LOG_PATH}?searchTerm=Alpha`)

    expect(await screen.findByText('Не вдалося завантажити журнал')).toBeVisible()
    expect(screen.queryByText('Нічого не знайдено')).toBeNull()
  })

  test('keeps the old rows until the filtered ones come', async () => {
    await renderLog()

    await screen.findAllByText(/Створено проєкт/)

    openFilters()
    await choose('Тип події', 'Доступ')

    expect(screen.queryByRole('status', { name: 'Завантаження' })).toBeNull()
    await waitFor(() => expect(getEventRows()).toHaveLength(1))
  })

  test('has the same filters on a narrow screen', async () => {
    await renderLog()

    openFilters()

    expect(screen.getByRole('combobox', { name: 'Тип події' })).toBeVisible()
    expect(screen.getByRole('searchbox', { name: 'Пошук' })).toBeVisible()
  })
})

describe('AuditFilters in the admin audit', () => {
  test('has the type and the two days, no author', async () => {
    await renderAdmin()

    openFilters()

    expect(screen.getByRole('combobox', { name: 'Тип події' })).toBeVisible()
    expect(screen.getByRole('button', { name: /^З / })).toBeVisible()
    expect(screen.getByRole('button', { name: /^По / })).toBeVisible()
    expect(screen.queryByRole('combobox', { name: 'Автор' })).toBeNull()
  })

  test('offers the groups of the account events', async () => {
    await renderAdmin()

    openFilters()
    fireEvent.click(screen.getByRole('combobox', { name: 'Тип події' }))
    await screen.findByRole('option', { name: 'Блокування' })

    expect(
      within(screen.getByRole('listbox'))
        .getAllByRole('option')
        .map((option) => option.getAttribute('aria-label')),
    ).toEqual(['Паролі та сесії', 'Блокування', 'Фонові задачі'])
  })

  test('searches and filters by the group, the address and the request follow', async () => {
    const { router, fetchMock } = await renderAdmin()

    await screen.findByText('Змінено пароль')

    fireEvent.change(screen.getByRole('searchbox', { name: 'Пошук' }), {
      target: { value: 'grace' },
    })

    await waitFor(() =>
      expect(router.state.location.search).toEqual({ searchTerm: 'grace' }),
    )

    openFilters()
    await choose('Тип події', 'Блокування')

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        searchTerm: 'grace',
        group: 'bans',
      }),
    )
    await waitFor(() => expect(getEventRows()).toHaveLength(1))

    expect(lastParams(fetchMock, ADMIN_AUDIT_PATH)).toEqual({
      page: '1',
      searchTerm: 'grace',
      type: 'account_banned,account_unbanned',
    })
    expect(screen.getByText('Тип події: Блокування')).toBeVisible()
  })

  test('shows the nothing-found state with a reset', async () => {
    const { router } = await renderAdmin(`${ADMIN_PATH}?searchTerm=nobody`)

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Нічого не знайдено' }),
    ).toBeVisible()

    fireEvent.click(screen.getByRole('button', RESET))

    await waitFor(() => expect(router.state.location.search).toEqual({}))
    await waitFor(() => expect(getEventRows()).toHaveLength(2))
  })
})
