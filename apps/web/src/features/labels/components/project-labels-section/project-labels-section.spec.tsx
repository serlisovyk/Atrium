import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT, type WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fakeSocket } from '@shared/testing/fake-socket'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { BUG_LABEL, stubLabelsApi } from '../../testing'

const SETTINGS_URL = '/workspaces/ada-lab/projects/WEB/settings'

const LABELS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/labels'

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

const OPS_LABEL = {
  id: 'c0000000-0000-4000-8000-0000000000aa',
  name: 'ops',
  color: 'green',
} as const

async function renderSection(
  role: WorkspaceRole = 'owner',
  url = SETTINGS_URL,
  options: Parameters<typeof stubLabelsApi>[2] = {},
) {
  const api = stubLabelsApi(
    { ...WORKSPACE, role },
    [PROJECT, ARCHIVED_PROJECT],
    options,
  )

  const result = await renderRoute(url)

  const heading = await screen.findByRole('heading', { level: 2, name: 'Мітки' })

  const element = heading.closest('section')

  if (!element) throw new Error('No labels section')

  return { ...api, ...result, section: within(element) }
}

describe('ProjectLabelsSection', () => {
  beforeEach(() => stubMatchMedia(true))

  test('lists the labels by name with their names as text', async () => {
    const { section } = await renderSection()

    const rows = await section.findAllByRole('listitem')

    expect(rows.map(({ textContent }) => textContent)).toEqual([
      'bug',
      'design',
      'docs',
    ])
  })

  test.each(['owner', 'admin', 'member'] as const)(
    'is in the settings of %s',
    async (role) => {
      await renderSection(role)

      expect(screen.getByRole('heading', { level: 1 })).toBeVisible()
    },
  )

  test('is the only section of a member', async () => {
    await renderSection('member')

    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map(({ textContent }) => textContent)

    expect(headings).toEqual(['Мітки'])
  })

  test('is after the statuses and before the guests for an owner', async () => {
    await renderSection('owner')

    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map(({ textContent }) => textContent)

    expect(headings).toEqual([
      'Загальне',
      'Статуси',
      'Мітки',
      'Гості',
      'Архів і видалення',
    ])
  })

  test('shows placeholder rows while the labels load', async () => {
    const api = stubLabelsApi(WORKSPACE, [PROJECT])

    const release = holdRequests(api.fetchMock, LABELS_PATH)

    await renderRoute(SETTINGS_URL)

    const loading = await screen.findByRole('status', {
      name: 'Завантаження міток',
    })

    expect(loading).toHaveAttribute('aria-busy', 'true')

    release()

    expect(await screen.findByText('bug')).toBeVisible()
  })

  test('shows a load error with a retry', async () => {
    const api = stubLabelsApi(WORKSPACE, [PROJECT])

    api.failLabels(true)

    await renderRoute(SETTINGS_URL)

    expect(await screen.findByText('Не вдалося завантажити мітки')).toBeVisible()

    api.failLabels(false)
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByText('bug')).toBeVisible()
  })

  test('says so when the project has no labels', async () => {
    const { section } = await renderSection('owner', SETTINGS_URL, { labels: [] })

    expect(await section.findByText('Міток ще немає')).toBeVisible()
    expect(section.queryByRole('list')).toBeNull()
  })

  test('lists the labels of an archived project without buttons', async () => {
    const { section } = await renderSection(
      'owner',
      '/workspaces/ada-lab/projects/OLD/settings',
    )

    expect(await section.findByText('bug')).toBeVisible()
    expect(
      section.getByText('Проєкт в архіві: відновіть його, щоб змінити мітки'),
    ).toBeVisible()
    expect(section.queryByRole('button')).toBeNull()
  })

  test('shows a label another tab created, without a reload', async () => {
    const { section, addLabel } = await renderSection()

    await section.findByText('bug')

    act(() => fakeSocket.serverConnects())
    addLabel(OPS_LABEL)
    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.LABEL_CREATED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        label: OPS_LABEL,
      })
    })

    expect(await section.findByText('ops')).toBeVisible()
  })

  test('drops a label another tab deleted, without a reload', async () => {
    const { section, removeLabel } = await renderSection()

    await section.findByText('bug')

    act(() => fakeSocket.serverConnects())
    removeLabel(BUG_LABEL.id)
    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.LABEL_DELETED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        labelId: BUG_LABEL.id,
      })
    })

    await waitFor(() => expect(section.queryByText('bug')).toBeNull())
  })

  test('shows a label another tab renamed, without a reload', async () => {
    const { section, replaceLabel } = await renderSection()

    await section.findByText('bug')

    const renamed = { ...BUG_LABEL, name: 'defect' }

    act(() => fakeSocket.serverConnects())
    replaceLabel(renamed)
    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.LABEL_UPDATED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        label: renamed,
      })
    })

    expect(await section.findByText('defect')).toBeVisible()
    expect(section.queryByText('bug')).toBeNull()
  })
})
