import { fireEvent, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { STATUSES, stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const SETTINGS_URL = '/workspaces/ada-lab/projects/WEB/settings'

const STATUSES_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/statuses'

async function renderSection(url = SETTINGS_URL) {
  const result = await renderRoute(url)

  const heading = await screen.findByRole('heading', { level: 2, name: 'Статуси' })

  const element = heading.closest('section')

  if (!element) throw new Error('No statuses section')

  return { ...result, section: within(element) }
}

describe('ProjectStatusesSection', () => {
  beforeEach(() => stubMatchMedia(true))

  test('lists the statuses in the board order with their categories', async () => {
    stubTasksApi(WORKSPACE, [PROJECT], { statuses: STATUSES })

    const { section } = await renderSection()

    const rows = await section.findAllByRole('listitem')

    expect(rows.map(({ textContent }) => textContent)).toEqual([
      expect.stringContaining('Backlog'),
      expect.stringContaining('To do'),
      expect.stringContaining('In progress'),
      expect.stringContaining('Done'),
    ])
    expect(within(rows[0] ?? document.body).getByText('Беклог')).toBeVisible()
    expect(within(rows[1] ?? document.body).getByText('Не розпочато')).toBeVisible()
    expect(within(rows[2] ?? document.body).getByText('У роботі')).toBeVisible()
    expect(within(rows[3] ?? document.body).getByText('Виконано')).toBeVisible()
  })

  test('is in the settings of the project only after the details and before the guests', async () => {
    stubTasksApi(WORKSPACE, [PROJECT])

    await renderSection()

    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map(({ textContent }) => textContent)

    expect(headings).toEqual(['Загальне', 'Статуси', 'Гості', 'Архів і видалення'])
  })

  test('shows placeholder rows while the statuses load', async () => {
    const api = stubTasksApi(WORKSPACE, [PROJECT])

    const release = holdRequests(api.fetchMock, STATUSES_PATH)

    await renderRoute(SETTINGS_URL)

    const loading = await screen.findByRole('status', {
      name: 'Завантаження статусів',
    })

    expect(loading).toHaveAttribute('aria-busy', 'true')

    release()

    expect(await screen.findByText('Backlog')).toBeVisible()
  })

  test('shows a load error with a retry', async () => {
    const api = stubTasksApi(WORKSPACE, [PROJECT])

    api.failStatuses(true)

    await renderRoute(SETTINGS_URL)

    expect(await screen.findByText('Не вдалося завантажити статуси')).toBeVisible()

    api.failStatuses(false)
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByText('Backlog')).toBeVisible()
  })

  test('lists the statuses of an archived project without buttons', async () => {
    stubTasksApi(WORKSPACE, [ARCHIVED_PROJECT])

    const { section } = await renderSection(
      '/workspaces/ada-lab/projects/OLD/settings',
    )

    expect(await section.findByText('Backlog')).toBeVisible()
    expect(
      section.getByText('Проєкт в архіві: відновіть його, щоб змінити статуси'),
    ).toBeVisible()
    expect(section.queryByRole('button')).toBeNull()
  })
})
