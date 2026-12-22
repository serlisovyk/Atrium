import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { holdRequests } from '@shared/testing/hold-requests'
import { fillField } from '@shared/testing/fill-field'
import { formatDate } from '@shared/utils/format-date'
import {
  ACTIVE_USER,
  ADMIN_USERS,
  BANNED_USER,
  OWN_ADMIN_USER,
  RESET_LINK_EXPIRES_AT,
  RESET_LINK_TOKEN,
  stubAdminApi,
} from '../../testing'

const PATH = '/admin/users'

const SEARCH_LABEL = 'Пошук'

type FetchMock = ReturnType<typeof stubAdminApi>['fetchMock']

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  })
}

afterEach(() => Reflect.deleteProperty(navigator, 'clipboard'))

async function renderScreen(options: Parameters<typeof stubAdminApi>[0] = {}) {
  const api = stubAdminApi(options)

  const result = await renderRoute(PATH, { isServerAdmin: true })

  await screen.findByText('linus@example.com')

  return { ...api, ...result }
}

function getRow(name: string) {
  const item = screen
    .getAllByRole('listitem')
    .find((listItem) => within(listItem).queryByText(name))

  if (!item) throw new Error(`No row for ${name}`)

  return within(item)
}

function getCalls(fetchMock: FetchMock, method: string, pathPart: string) {
  return fetchMock.mock.calls
    .map(([request]) => request)
    .filter((request) => {
      return request.method === method && request.url.includes(pathPart)
    })
}

function getListParams(fetchMock: FetchMock) {
  return getCalls(fetchMock, 'GET', '/admin/users').map(
    ({ url }) => new URL(url).searchParams,
  )
}

describe('The picture of an account', () => {
  test('is shown in the list', async () => {
    const avatarUrl = 'https://s.test/a.webp'

    await renderScreen({ users: [{ ...ACTIVE_USER, avatarUrl }] })

    const avatar = screen.getByRole('img', { name: ACTIVE_USER.name })

    expect(avatar.querySelector('img')).toHaveAttribute('src', avatarUrl)
  })
})

describe('AdminUsersScreen', () => {
  test('lists the accounts with their email', async () => {
    await renderScreen()

    expect(screen.getAllByRole('listitem')).toHaveLength(ADMIN_USERS.length)
    expect(screen.getByText('grace@example.com')).toBeVisible()
    expect(screen.getByText('linus@example.com')).toBeVisible()
  })

  test('lets the accounts slide in when the screen opens', async () => {
    await renderScreen()

    for (const row of screen.getAllByRole('listitem')) {
      expect(row).toHaveAttribute('data-row-motion', 'enter')
    }
  })

  test('shows the accounts of a new search without motion', async () => {
    await renderScreen()

    fillField(SEARCH_LABEL, 'linus')
    fireEvent.click(screen.getByRole('button', { name: 'Знайти' }))

    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1))

    expect(screen.getByRole('listitem')).not.toHaveAttribute('data-row-motion')
  })

  test('shows five placeholder rows while the accounts load', async () => {
    const { fetchMock } = stubAdminApi()
    const release = holdRequests(fetchMock, '/api/v1/admin/users')

    await renderRoute(PATH, { isServerAdmin: true })

    const list = await screen.findByRole('status', { name: 'Завантаження' })

    expect(list.children).toHaveLength(5)
    expect(screen.queryByRole('listitem')).toBeNull()
    expect(screen.getByRole('searchbox', { name: SEARCH_LABEL })).toBeVisible()

    release()

    expect(await screen.findByText('linus@example.com')).toBeVisible()
    expect(screen.queryByRole('status', { name: 'Завантаження' })).toBeNull()
  })

  test('shows the reason of a banned account in the list', async () => {
    await renderScreen()

    const row = getRow(BANNED_USER.name)

    expect(row.getByText('Заблоковано')).toBeVisible()
    expect(row.getByText('Причина: Spam')).toBeVisible()
    expect(getRow(ACTIVE_USER.name).queryByText('Заблоковано')).toBeNull()
  })

  test('searches by the typed text and keeps it in the address', async () => {
    const { fetchMock, router } = await renderScreen()

    fillField(SEARCH_LABEL, 'linus')
    fireEvent.click(screen.getByRole('button', { name: 'Знайти' }))

    await waitFor(() => expect(screen.queryByText('grace@example.com')).toBeNull())

    expect(screen.getByRole('listitem')).toHaveTextContent('linus@example.com')
    expect(getListParams(fetchMock).at(-1)?.get('searchTerm')).toBe('linus')
    expect(router.state.location.search).toEqual({ searchTerm: 'linus' })
  })

  test('marks the matches of the search in the name and the email', async () => {
    await renderScreen()

    fillField(SEARCH_LABEL, 'ada')
    fireEvent.click(screen.getByRole('button', { name: 'Знайти' }))

    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1))

    const marks = Array.from(document.querySelectorAll('mark'))

    expect(marks.map(({ textContent }) => textContent)).toEqual(['Ada', 'ada'])
  })

  test('marks nothing without a search', async () => {
    await renderScreen()

    expect(document.querySelector('mark')).toBeNull()
  })

  test('treats the search as plain text', async () => {
    await renderScreen()

    fillField(SEARCH_LABEL, 'a+b')
    fireEvent.click(screen.getByRole('button', { name: 'Знайти' }))

    expect(await screen.findByText('Нікого не знайдено')).toBeVisible()
    expect(document.querySelector('mark')).toBeNull()
  })

  test('says so when the search finds nobody', async () => {
    await renderScreen()

    fillField(SEARCH_LABEL, 'nobody')
    fireEvent.click(screen.getByRole('button', { name: 'Знайти' }))

    expect(await screen.findByText('Нікого не знайдено')).toBeVisible()
  })

  test('opens with the search of the address', async () => {
    stubAdminApi()

    await renderRoute(`${PATH}?searchTerm=grace`, { isServerAdmin: true })

    expect(await screen.findByRole('listitem')).toHaveTextContent(
      'grace@example.com',
    )
    expect(screen.queryByText('linus@example.com')).toBeNull()
    expect(screen.getByRole('searchbox', { name: SEARCH_LABEL })).toHaveValue(
      'grace',
    )
  })

  test('goes through the pages and returns to page 1 on a new search', async () => {
    const many = Array.from({ length: 25 }, (_, index) => ({
      ...ACTIVE_USER,
      id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      email: `user${index}@example.com`,
      name: `User ${index}`,
    }))
    const { fetchMock } = await renderScreen({ users: [...ADMIN_USERS, ...many] })

    expect(screen.getByText('Сторінка 1 з 2')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Назад' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Далі' }))

    expect(await screen.findByText('Сторінка 2 з 2')).toBeVisible()
    expect(getListParams(fetchMock).at(-1)?.get('page')).toBe('2')
    expect(screen.getByRole('button', { name: 'Далі' })).toBeDisabled()

    fillField(SEARCH_LABEL, 'user')
    fireEvent.click(screen.getByRole('button', { name: 'Знайти' }))

    expect(await screen.findByText('Сторінка 1 з 2')).toBeVisible()
  })

  test('goes to the last page when the address is past the end', async () => {
    const many = Array.from({ length: 25 }, (_, index) => ({
      ...ACTIVE_USER,
      id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      email: `user${index}@example.com`,
      name: `User ${index}`,
    }))
    const { fetchMock } = stubAdminApi({ users: [...ADMIN_USERS, ...many] })

    const { router } = await renderRoute(`${PATH}?page=99`, {
      isServerAdmin: true,
    })

    expect(await screen.findByText('Сторінка 2 з 2')).toBeVisible()
    expect(router.state.location.search).toEqual({ page: 2 })
    expect(getListParams(fetchMock)).toHaveLength(2)
  })

  test('goes to the first page of a search that finds nobody', async () => {
    stubAdminApi()

    const { router } = await renderRoute(`${PATH}?searchTerm=nobody&page=3`, {
      isServerAdmin: true,
    })

    expect(await screen.findByText('Нікого не знайдено')).toBeVisible()
    await waitFor(() =>
      expect(router.state.location.search).toEqual({ searchTerm: 'nobody' }),
    )
  })

  test('keeps the address when the list does not load', async () => {
    const api = stubAdminApi()

    api.setIsListFailing(true)

    const { router } = await renderRoute(`${PATH}?page=99`, {
      isServerAdmin: true,
    })

    expect(
      await screen.findByText('Не вдалося завантажити користувачів'),
    ).toBeVisible()
    expect(router.state.location.search).toEqual({ page: 99 })
    expect(getListParams(api.fetchMock)).toHaveLength(1)
  })

  test('does not offer to ban, unban or make a link for the own account', async () => {
    await renderScreen()

    const row = getRow(OWN_ADMIN_USER.name)

    expect(row.queryByRole('button', { name: /Заблокувати/ })).toBeNull()
    expect(row.queryByRole('button', { name: /Розблокувати/ })).toBeNull()
    expect(row.queryByRole('button', { name: /Посилання/ })).toBeNull()
  })

  test('offers to ban only an account that is not banned', async () => {
    await renderScreen()

    expect(
      getRow(BANNED_USER.name).queryByRole('button', { name: /Заблокувати/ }),
    ).toBeNull()
    expect(
      getRow(ACTIVE_USER.name).queryByRole('button', { name: /Розблокувати/ }),
    ).toBeNull()
  })

  test('bans an account with a reason and shows it in the list', async () => {
    await renderScreen()

    fireEvent.click(screen.getByRole('button', { name: 'Заблокувати: Linus' }))

    const dialog = within(await screen.findByRole('dialog'))

    fillField('Причина', 'Abuse')
    fireEvent.click(dialog.getByRole('button', { name: 'Заблокувати' }))

    expect(await getRow('Linus').findByText('Причина: Abuse')).toBeVisible()
  })

  test('does not ban without a reason', async () => {
    const { fetchMock } = await renderScreen()

    fireEvent.click(screen.getByRole('button', { name: 'Заблокувати: Linus' }))

    const dialog = within(await screen.findByRole('dialog'))

    fireEvent.click(dialog.getByRole('button', { name: 'Заблокувати' }))

    expect(await dialog.findByText("Обов'язкове поле")).toBeVisible()
    expect(getCalls(fetchMock, 'POST', '/ban')).toHaveLength(0)
  })

  test('unbans a banned account after the confirmation', async () => {
    const { fetchMock } = await renderScreen()

    fireEvent.click(screen.getByRole('button', { name: 'Розблокувати: Grace' }))

    const dialog = within(await screen.findByRole('dialog'))

    fireEvent.click(dialog.getByRole('button', { name: 'Розблокувати' }))

    await waitFor(() => expect(getRow('Grace').queryByText(/Причина/)).toBeNull())

    expect(getCalls(fetchMock, 'POST', `/${BANNED_USER.id}/unban`)).toHaveLength(1)
  })

  test('shows the reset link once and copies it', async () => {
    const writeText = vi.fn(() => Promise.resolve())

    stubClipboard(writeText)

    const { fetchMock } = await renderScreen()

    fireEvent.click(
      screen.getByRole('button', { name: 'Посилання для скидання: Linus' }),
    )

    const dialog = within(await screen.findByRole('dialog'))
    const link = `${window.location.origin}/reset/${RESET_LINK_TOKEN}`

    const field = dialog.getByRole('textbox', { name: 'Посилання' })

    expect(field).toHaveValue(link)
    expect(field).toHaveAccessibleDescription(
      `Посилання показується лише раз: передайте його власнику акаунта зараз. Діє до ${formatDate(RESET_LINK_EXPIRES_AT, 'uk')}`,
    )

    fireEvent.click(dialog.getByRole('button', { name: 'Скопіювати' }))

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(link))

    expect(await dialog.findByRole('status')).toHaveTextContent('Скопійовано')

    fireEvent.click(dialog.getByRole('button', { name: 'Готово' }))

    await waitFor(() => expect(screen.queryByDisplayValue(link)).toBeNull())

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(getCalls(fetchMock, 'POST', '/reset-link')).toHaveLength(1)
  })

  test('makes a new link each time it is asked for', async () => {
    const { fetchMock } = await renderScreen()

    const button = screen.getByRole('button', {
      name: 'Посилання для скидання: Linus',
    })

    fireEvent.click(button)
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Готово',
      }),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    fireEvent.click(button)
    await screen.findByRole('dialog')

    expect(getCalls(fetchMock, 'POST', '/reset-link')).toHaveLength(2)
  })

  test('offers to retry when the list does not load', async () => {
    const api = stubAdminApi()

    api.setIsListFailing(true)

    await renderRoute(PATH, { isServerAdmin: true })

    expect(
      await screen.findByText('Не вдалося завантажити користувачів'),
    ).toBeVisible()

    api.setIsListFailing(false)
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByText('linus@example.com')).toBeVisible()
  })
})
