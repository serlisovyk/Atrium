import { fireEvent, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { Member } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { errorResponse } from '@shared/testing/error-response'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { GUEST_MEMBER, MEMBERS, OWNER_MEMBER } from '@features/members/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  ARCHIVED_PROJECT,
  PROJECT,
  PROJECT_GUEST,
  stubProjectsApi,
} from '../../testing'

const SETTINGS_URL = '/workspaces/ada-lab/projects/WEB/settings/access'

const GUESTS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/guests'

const SECOND_GUEST: Member = {
  ...GUEST_MEMBER,
  userId: '6e5b4a8b-0f4c-4e5d-9b4f-4acd0e5c4f06',
  name: 'Tim',
  email: 'tim@example.com',
}

const WORKSPACE_MEMBERS: readonly Member[] = [...MEMBERS, SECOND_GUEST]

const REMOVE_MARGARET = 'Прибрати гостя Margaret'

const ADD_TIM = 'Додати гостя Tim'

interface RenderGuestsOptions {
  members?: readonly Member[]
  guests?: boolean
  url?: string
}

async function renderGuests({
  members = WORKSPACE_MEMBERS,
  guests = true,
  url = SETTINGS_URL,
}: RenderGuestsOptions = {}) {
  const api = stubProjectsApi(WORKSPACE, [PROJECT, ARCHIVED_PROJECT], {
    members,
    guests: guests ? { WEB: [PROJECT_GUEST], OLD: [PROJECT_GUEST] } : {},
  })

  const result = await renderRoute(url)

  const heading = await screen.findByRole('heading', { level: 2, name: 'Доступ' })

  const element = heading.closest('section')

  if (!element) throw new Error('No guests section')

  return { ...api, ...result, section: within(element) }
}

function getRequestsOfMethod(
  fetchMock: ReturnType<typeof stubProjectsApi>['fetchMock'],
  requestMethod: string,
) {
  return fetchMock.mock.calls
    .map(([request]) => request)
    .filter(({ method }) => method === requestMethod)
}

describe('ProjectGuestsSection', () => {
  beforeEach(() => stubMatchMedia(true))

  test('links to the help about guests', async () => {
    const { section } = await renderGuests()

    expect(section.getByRole('link', { name: 'Що таке гості?' })).toHaveAttribute(
      'href',
      '/help/workspaces',
    )
  })

  test('lists the guests of the project and offers the other guests of the workspace', async () => {
    const { section } = await renderGuests()

    expect(await section.findByText('margaret@example.com')).toBeVisible()
    expect(section.getByRole('button', { name: REMOVE_MARGARET })).toBeVisible()
    expect(
      section.getByRole('heading', { level: 3, name: 'Додати гостя' }),
    ).toBeVisible()
    expect(section.getByRole('button', { name: ADD_TIM })).toBeVisible()
    expect(
      section.queryByRole('button', { name: 'Додати гостя Margaret' }),
    ).toBeNull()
  })

  test('says the project has no guests yet', async () => {
    const { section } = await renderGuests({ guests: false })

    expect(await section.findByText('У проєкті поки немає гостей')).toBeVisible()
    expect(
      section.getByRole('button', { name: 'Додати гостя Margaret' }),
    ).toBeVisible()
    expect(section.getByRole('button', { name: ADD_TIM })).toBeVisible()
  })

  test('adds a guest at once and moves them to the list of the project', async () => {
    const { section, fetchMock } = await renderGuests()

    fireEvent.click(await section.findByRole('button', { name: ADD_TIM }))

    expect(
      await section.findByRole('button', { name: 'Прибрати гостя Tim' }),
    ).toBeVisible()
    expect(section.queryByRole('button', { name: ADD_TIM })).toBeNull()
    expect(section.getByText('Усіх гостей простору вже додано')).toBeVisible()

    const [request] = getRequestsOfMethod(fetchMock, 'POST')

    expect(new URL(request?.url ?? '').pathname).toBe(GUESTS_PATH)
    await expect(request?.json()).resolves.toEqual({ userId: SECOND_GUEST.userId })
  })

  test('removes a guest without asking and offers them to add again', async () => {
    const { section, fetchMock } = await renderGuests()

    fireEvent.click(await section.findByRole('button', { name: REMOVE_MARGARET }))

    expect(
      await section.findByRole('button', { name: 'Додати гостя Margaret' }),
    ).toBeVisible()
    expect(section.queryByRole('button', { name: REMOVE_MARGARET })).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()

    const [request] = getRequestsOfMethod(fetchMock, 'DELETE')

    expect(new URL(request?.url ?? '').pathname).toBe(
      `${GUESTS_PATH}/${PROJECT_GUEST.userId}`,
    )
  })

  test('hints at inviting a guest when the workspace has none', async () => {
    const { section } = await renderGuests({
      members: [OWNER_MEMBER],
      guests: false,
    })

    expect(await section.findByText(/У просторі немає гостей/)).toBeVisible()
    expect(
      section.getByRole('link', { name: 'Запросіть гостя на сторінці учасників' }),
    ).toHaveAttribute('href', '/workspaces/ada-lab/members')
    expect(section.queryByRole('button', { name: /Додати гостя/ })).toBeNull()
  })

  test('shows the message of a person who is no longer a guest', async () => {
    const { section, fetchMock } = await renderGuests()

    const button = await section.findByRole('button', { name: ADD_TIM })

    fetchMock.mockImplementationOnce(() =>
      Promise.resolve(errorResponse(422, 'NOT_A_GUEST')),
    )
    fireEvent.click(button)

    expect(await section.findByRole('alert')).toHaveTextContent(
      'Цей учасник більше не гість',
    )
    expect(section.getByRole('button', { name: ADD_TIM })).toBeVisible()
  })

  test('shows the general message when removing fails', async () => {
    const { section, fetchMock } = await renderGuests()

    const button = await section.findByRole('button', { name: REMOVE_MARGARET })

    fetchMock.mockImplementationOnce(() =>
      Promise.resolve(errorResponse(500, 'INTERNAL')),
    )
    fireEvent.click(button)

    expect(await section.findByRole('alert')).toHaveTextContent('Щось пішло не так')
    expect(section.getByRole('button', { name: REMOVE_MARGARET })).toBeVisible()
  })

  test('manages the guests of an archived project too', async () => {
    const { section } = await renderGuests({
      url: '/workspaces/ada-lab/projects/OLD/settings/access',
    })

    expect(
      await section.findByRole('button', { name: REMOVE_MARGARET }),
    ).toBeVisible()
    expect(section.getByRole('button', { name: ADD_TIM })).toBeEnabled()
  })

  test('shows placeholder rows while the guests load', async () => {
    const api = stubProjectsApi(WORKSPACE, [PROJECT], {
      members: WORKSPACE_MEMBERS,
      guests: { WEB: [PROJECT_GUEST] },
    })

    const release = api.holdGuests()

    await renderRoute(SETTINGS_URL)

    const loading = await screen.findByRole('status', {
      name: 'Завантаження гостей',
    })

    expect(loading).toHaveAttribute('aria-busy', 'true')

    release()

    expect(
      await screen.findByRole('button', { name: REMOVE_MARGARET }),
    ).toBeVisible()
    expect(
      screen.queryByRole('status', { name: 'Завантаження гостей' }),
    ).not.toBeInTheDocument()
  })

  test('shows an alert and a retry when the guests do not load', async () => {
    const api = stubProjectsApi(WORKSPACE, [PROJECT], {
      members: WORKSPACE_MEMBERS,
      guests: { WEB: [PROJECT_GUEST] },
    })

    api.failGuests(true)

    await renderRoute(SETTINGS_URL)

    expect(await screen.findByText('Не вдалося завантажити гостей')).toBeVisible()

    api.failGuests(false)
    fireEvent.click(
      within(screen.getByRole('region', { name: 'Доступ' })).getByRole('button', {
        name: 'Спробувати ще раз',
      }),
    )

    expect(
      await screen.findByRole('button', { name: REMOVE_MARGARET }),
    ).toBeVisible()
  })
})
