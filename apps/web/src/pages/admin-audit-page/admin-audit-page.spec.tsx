import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { holdRequests } from '@shared/testing/hold-requests'
import { buildAuditEvent, stubAuditApi } from '@features/audit/testing'

const PATH = '/admin/audit'

const AUDIT_PATH = '/api/v1/admin/audit'

const TITLE = 'Журнал акаунтів'

const BAN_TEXT = 'Заблоковано акаунт Grace. Причина: Spam'

type StubOptions = Parameters<typeof stubAuditApi>[0]

function countAuditRequests(
  fetchMock: ReturnType<typeof stubAuditApi>['fetchMock'],
) {
  return fetchMock.mock.calls.filter(([request]) => {
    return new URL(request.url).pathname === AUDIT_PATH
  }).length
}

function getRows() {
  return within(screen.getByRole('main')).getAllByRole('listitem')
}

function buildEvents(count: number) {
  return Array.from({ length: count }, (_value, index) =>
    buildAuditEvent(index + 1, { type: 'password_changed', details: null }),
  )
}

async function renderAuditPage(options: StubOptions = {}, path = PATH) {
  const api = stubAuditApi(options)

  const result = await renderRoute(path, { isServerAdmin: true })

  return { ...api, ...result }
}

describe('AdminAuditPage', () => {
  test('sends the search, the groups and the days of the address, never an author', async () => {
    const { fetchMock } = await renderAuditPage(
      {},
      `${PATH}?searchTerm=grace&group=bans&actorId=2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02&from=2026-12-01`,
    )

    await screen.findByText(BAN_TEXT)

    const params = fetchMock.mock.calls
      .map(([request]) => new URL(request.url))
      .filter(({ pathname }) => pathname === AUDIT_PATH)
      .map(({ searchParams }) => Object.fromEntries(searchParams))
      .at(-1)

    expect(params).toEqual({
      page: '1',
      searchTerm: 'grace',
      type: 'account_banned,account_unbanned',
      from: '2026-12-01',
    })
  })

  test('shows the server admin the events newest first under one h1', async () => {
    await renderAuditPage()

    expect(
      await screen.findByRole('heading', { level: 1, name: TITLE }),
    ).toBeVisible()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)

    await screen.findByText(BAN_TEXT)

    const rows = getRows()

    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent(BAN_TEXT)
    expect(rows[1]).toHaveTextContent('Змінено пароль')
    expect(rows[1]).toHaveTextContent('grace@example.com')
  })

  test('shows five placeholder rows while the events load', async () => {
    const { fetchMock } = stubAuditApi()
    const release = holdRequests(fetchMock, AUDIT_PATH)

    await renderRoute(PATH, { isServerAdmin: true })

    const list = await screen.findByRole('status', { name: 'Завантаження' })

    expect(list.children).toHaveLength(5)
    expect(within(screen.getByRole('main')).queryByRole('listitem')).toBeNull()

    release()

    expect(await screen.findByText(BAN_TEXT)).toBeVisible()
    expect(screen.queryByRole('status', { name: 'Завантаження' })).toBeNull()
  })

  test('answers like an unknown page to another account and asks for no events', async () => {
    const { fetchMock } = stubAuditApi()

    await renderRoute(PATH, { isServerAdmin: false })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Сторінку не знайдено' }),
    ).toBeVisible()
    expect(countAuditRequests(fetchMock)).toBe(0)
  })

  test('sends a signed-out visitor to the login screen', async () => {
    const { fetchMock } = stubAuditApi()

    const { router } = await renderRoute(PATH, { isSignedIn: false })

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))

    expect(countAuditRequests(fetchMock)).toBe(0)
  })

  test('shows an empty state for a log without events', async () => {
    await renderAuditPage({ accountEvents: [] })

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Подій поки немає' }),
    ).toBeVisible()
  })

  test('shows the retry alert when the load fails and loads on retry', async () => {
    const { setIsListFailing } = await renderAuditPage({ isListFailing: true })

    expect(await screen.findByText('Не вдалося завантажити журнал')).toBeVisible()

    setIsListFailing(false)

    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByText(BAN_TEXT)).toBeVisible()
  })

  test('pages through the events and keeps the page in the address', async () => {
    const { router } = await renderAuditPage({ accountEvents: buildEvents(25) })

    await screen.findByText('Сторінка 1 з 2')

    expect(getRows()).toHaveLength(20)

    fireEvent.click(screen.getByRole('button', { name: 'Далі' }))

    await screen.findByText('Сторінка 2 з 2')

    expect(router.state.location.search).toEqual({ page: 2 })

    await waitFor(() => expect(getRows()).toHaveLength(5))
  })

  test('goes to the last page when the address is past the end', async () => {
    const { router, fetchMock } = await renderAuditPage(
      { accountEvents: buildEvents(25) },
      `${PATH}?page=99`,
    )

    expect(await screen.findByText('Сторінка 2 з 2')).toBeVisible()
    expect(router.state.location.search).toEqual({ page: 2 })
    await waitFor(() => expect(getRows()).toHaveLength(5))
    expect(countAuditRequests(fetchMock)).toBe(2)
  })

  test('goes to the first page when the log has no events', async () => {
    const { router } = await renderAuditPage({ accountEvents: [] }, `${PATH}?page=4`)

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Подій поки немає' }),
    ).toBeVisible()
    await waitFor(() => expect(router.state.location.search).toEqual({}))
  })

  test('keeps the address when the load fails', async () => {
    const { router, fetchMock } = await renderAuditPage(
      { isListFailing: true },
      `${PATH}?page=99`,
    )

    expect(await screen.findByText('Не вдалося завантажити журнал')).toBeVisible()
    expect(router.state.location.search).toEqual({ page: 99 })
    expect(countAuditRequests(fetchMock)).toBe(1)
  })

  test('has its entry in the account sidebar of the admin', async () => {
    stubAuditApi()

    const { router } = await renderRoute('/account', { isServerAdmin: true })

    fireEvent.click(await screen.findByRole('link', { name: TITLE, hidden: true }))

    await waitFor(() => expect(router.state.location.pathname).toBe(PATH))
  })

  test('has no links of its own, the account sidebar holds them', async () => {
    await renderAuditPage()

    await screen.findByRole('heading', { level: 1 })

    expect(within(screen.getByRole('main')).queryByRole('link')).toBeNull()
  })

  test('keeps the sidebar entry from another account', async () => {
    stubAuditApi()

    await renderRoute('/account', { isServerAdmin: false })

    await screen.findByRole('link', { name: 'Безпека', hidden: true })

    expect(screen.queryByRole('link', { name: TITLE, hidden: true })).toBeNull()
  })
})
