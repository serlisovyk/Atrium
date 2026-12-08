import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { stubAdminApi } from '@features/admin/testing'

const PATH = '/admin/users'

const USERS_PATH = '/api/v1/admin/users'

type FetchMock = ReturnType<typeof stubAdminApi>['fetchMock']

function countUsersRequests(fetchMock: FetchMock) {
  return fetchMock.mock.calls.filter(([request]) => {
    return new URL(request.url).pathname === USERS_PATH
  }).length
}

describe('AdminUsersPage', () => {
  test('shows the list to the server admin under one h1', async () => {
    stubAdminApi({ isServerAdmin: true })

    await renderRoute(PATH, { isServerAdmin: null })

    expect(await screen.findByText('linus@example.com')).toBeVisible()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Користувачі' }),
    ).toBeVisible()
  })

  test('answers like an unknown page to another account and asks for no data', async () => {
    const { fetchMock } = stubAdminApi({ isServerAdmin: false })

    await renderRoute(PATH, { isServerAdmin: null })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Сторінку не знайдено' }),
    ).toBeVisible()
    expect(screen.queryByRole('searchbox')).toBeNull()
    expect(countUsersRequests(fetchMock)).toBe(0)
  })

  test('answers the same when the account is known not to be the admin', async () => {
    const { fetchMock } = stubAdminApi({ isServerAdmin: true })

    await renderRoute(PATH, { isServerAdmin: false })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Сторінку не знайдено' }),
    ).toBeVisible()
    expect(countUsersRequests(fetchMock)).toBe(0)
  })

  test('sends a signed-out visitor to the login screen', async () => {
    const { fetchMock } = stubAdminApi({ isServerAdmin: true })

    const { router } = await renderRoute(PATH, { isSignedIn: false })

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))

    expect(countUsersRequests(fetchMock)).toBe(0)
  })

  test('has its entry in the user menu of the admin', async () => {
    stubAdminApi({ isServerAdmin: true })

    const { router } = await renderRoute(`${PATH}?searchTerm=grace`, {
      isServerAdmin: true,
    })

    await screen.findByRole('listitem')

    fireEvent.click(
      screen.getByRole('menuitem', { name: 'Користувачі', hidden: true }),
    )

    await waitFor(() => expect(router.state.location.search).toEqual({}))

    expect(router.state.location.pathname).toBe(PATH)
  })

  test('has no links of its own, the account sidebar holds them', async () => {
    stubAdminApi({ isServerAdmin: true })

    await renderRoute(PATH, { isServerAdmin: true })

    await screen.findAllByRole('listitem')

    expect(within(screen.getByRole('main')).queryByRole('link')).toBeNull()
  })

  test('keeps the menu item from another account', async () => {
    stubAdminApi({ isServerAdmin: false })

    await renderRoute(PATH, { isServerAdmin: false })

    await screen.findByRole('menuitem', { name: 'Акаунт', hidden: true })

    expect(
      screen.queryByRole('menuitem', { name: 'Користувачі', hidden: true }),
    ).toBeNull()
  })
})
