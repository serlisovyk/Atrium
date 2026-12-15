import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT, type WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { errorResponse } from '@shared/testing/error-response'
import { fakeSocket } from '@shared/testing/fake-socket'
import { fillField } from '@shared/testing/fill-field'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { BUG_LABEL, stubLabelsApi } from '../../testing'

const SETTINGS_URL = '/workspaces/ada-lab/projects/WEB/settings/labels'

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

  test('links to the help about labels, for a member too', async () => {
    const { section } = await renderSection('member')

    expect(section.getByRole('link', { name: 'Що таке мітки?' })).toHaveAttribute(
      'href',
      '/help/projects',
    )
  })

  test('lists the labels by name with their names as text', async () => {
    const { section } = await renderSection()

    const rows = await section.findAllByRole('listitem')

    expect(rows.map(({ textContent }) => textContent)).toEqual([
      expect.stringMatching(/^bug/),
      expect.stringMatching(/^design/),
      expect.stringMatching(/^docs/),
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
      '/workspaces/ada-lab/projects/OLD/settings/labels',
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

  describe('adding', () => {
    async function openAddDialog(role: WorkspaceRole = 'member') {
      const result = await renderSection(role)

      fireEvent.click(await screen.findByRole('button', { name: 'Додати мітку' }))

      return { ...result, dialog: within(await screen.findByRole('dialog')) }
    }

    test.each(['owner', 'admin', 'member'] as const)(
      'offers %s the button',
      async (role) => {
        await renderSection(role)

        expect(screen.getByRole('button', { name: 'Додати мітку' })).toBeVisible()
      },
    )

    test('creates a label from the dialog and lists it', async () => {
      const { fetchMock, dialog, section } = await openAddDialog()

      expect(dialog.getByRole('heading', { name: 'Нова мітка' })).toBeVisible()
      expect(dialog.getByLabelText('Колір')).toHaveValue('gray')

      fillField('Назва', ' ops ')
      fireEvent.change(dialog.getByLabelText('Колір'), {
        target: { value: 'green' },
      })
      fireEvent.click(dialog.getByRole('button', { name: 'Додати' }))

      expect(await section.findByText('ops')).toBeVisible()

      const [post] = fetchMock.mock.calls
        .map(([request]) => request)
        .filter(({ method }) => method === 'POST')

      expect(new URL(post?.url ?? '').pathname).toBe(LABELS_PATH)
      await expect(post?.json()).resolves.toEqual({ name: 'ops', color: 'green' })
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    })

    test('stops a blank name at the field and sends nothing', async () => {
      const { fetchMock, dialog } = await openAddDialog()

      fillField('Назва', '   ')
      fireEvent.click(dialog.getByRole('button', { name: 'Додати' }))

      await waitFor(() => expect(dialog.getByLabelText('Назва')).toBeInvalid())

      expect(
        fetchMock.mock.calls.filter(([{ method }]) => method === 'POST'),
      ).toHaveLength(0)
    })

    test('shows a name taken in the project, whatever its case, at the field', async () => {
      const { dialog } = await openAddDialog()

      fillField('Назва', 'BUG')
      fireEvent.click(dialog.getByRole('button', { name: 'Додати' }))

      await waitFor(() => expect(dialog.getByLabelText('Назва')).toBeInvalid())

      expect(dialog.getByLabelText('Назва')).toHaveAccessibleDescription(
        'Ця назва вже зайнята',
      )
      expect(screen.getByRole('dialog')).toBeVisible()
    })
  })

  describe('editing', () => {
    async function openEditDialog(name: string) {
      const result = await renderSection('member')

      fireEvent.click(
        await screen.findByRole('button', { name: `Змінити мітку ${name}` }),
      )

      return { ...result, dialog: within(await screen.findByRole('dialog')) }
    }

    test('opens with the current values and saves the change', async () => {
      const { fetchMock, dialog, section } = await openEditDialog('bug')

      expect(dialog.getByRole('heading', { name: 'Змінити мітку' })).toBeVisible()
      expect(dialog.getByLabelText('Назва')).toHaveValue('bug')
      expect(dialog.getByLabelText('Колір')).toHaveValue('red')

      fillField('Назва', 'defect')
      fireEvent.change(dialog.getByLabelText('Колір'), { target: { value: 'blue' } })
      fireEvent.click(dialog.getByRole('button', { name: 'Зберегти' }))

      expect(await section.findByText('defect')).toBeVisible()
      expect(section.queryByText('bug')).toBeNull()

      const [patch] = fetchMock.mock.calls
        .map(([request]) => request)
        .filter(({ method }) => method === 'PATCH')

      expect(new URL(patch?.url ?? '').pathname).toBe(
        `${LABELS_PATH}/${BUG_LABEL.id}`,
      )
      await expect(patch?.json()).resolves.toEqual({ name: 'defect', color: 'blue' })
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    })

    test('shows a name that another label has at the field', async () => {
      const { dialog } = await openEditDialog('bug')

      fillField('Назва', 'Docs')
      fireEvent.click(dialog.getByRole('button', { name: 'Зберегти' }))

      await waitFor(() => expect(dialog.getByLabelText('Назва')).toBeInvalid())

      expect(dialog.getByLabelText('Назва')).toHaveAccessibleDescription(
        'Ця назва вже зайнята',
      )
    })
  })

  describe('deleting', () => {
    async function openDeleteDialog(role: WorkspaceRole = 'member') {
      const result = await renderSection(role)

      fireEvent.click(
        await screen.findByRole('button', { name: 'Видалити мітку bug' }),
      )

      return { ...result, dialog: within(await screen.findByRole('dialog')) }
    }

    function getDeleteRequests(
      fetchMock: Awaited<ReturnType<typeof renderSection>>['fetchMock'],
    ) {
      return fetchMock.mock.calls
        .map(([request]) => request)
        .filter(({ method }) => method === 'DELETE')
    }

    test('asks first, says the label leaves the tasks and sends nothing on opening', async () => {
      const { dialog, fetchMock } = await openDeleteDialog()

      expect(dialog.getByRole('heading', { name: 'Видалити мітку?' })).toBeVisible()
      expect(
        dialog.getByText('Мітку «bug» буде видалено і знято з усіх задач.'),
      ).toBeVisible()
      expect(getDeleteRequests(fetchMock)).toHaveLength(0)
    })

    test('deletes the label on confirming and drops it from the list', async () => {
      const { dialog, fetchMock, section } = await openDeleteDialog()

      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      await waitFor(() => expect(section.queryByText('bug')).toBeNull())

      const [request] = getDeleteRequests(fetchMock)

      expect(new URL(request?.url ?? '').pathname).toBe(
        `${LABELS_PATH}/${BUG_LABEL.id}`,
      )
      expect(section.getByText('design')).toBeVisible()
    })

    test('asks for the templates again, because the label leaves them too', async () => {
      const { fetchMock } = await renderSection('owner')

      const countReads = () =>
        fetchMock.mock.calls.filter(([request]) => {
          return request.method === 'GET' && request.url.endsWith('/task-templates')
        }).length

      fireEvent.click(screen.getByRole('link', { name: 'Шаблони' }))
      await screen.findByRole('heading', { level: 2, name: 'Шаблони' })
      fireEvent.click(screen.getByRole('link', { name: 'Мітки' }))
      fireEvent.click(
        await screen.findByRole('button', { name: 'Видалити мітку bug' }),
      )

      const before = countReads()

      fireEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Видалити',
        }),
      )
      await waitFor(() => expect(getDeleteRequests(fetchMock)).toHaveLength(1))
      fireEvent.click(screen.getByRole('link', { name: 'Шаблони' }))

      await waitFor(() => expect(countReads()).toBeGreaterThan(before))
    })

    test('keeps the label when the dialog is cancelled', async () => {
      const { dialog, fetchMock, section } = await openDeleteDialog()

      fireEvent.click(dialog.getByRole('button', { name: 'Скасувати' }))

      expect(getDeleteRequests(fetchMock)).toHaveLength(0)
      expect(section.getByText('bug')).toBeVisible()
    })

    test('shows an alert when the delete fails and keeps the label', async () => {
      const { dialog, fetchMock, section } = await openDeleteDialog()

      fetchMock.mockImplementationOnce(() =>
        Promise.resolve(errorResponse(500, 'INTERNAL')),
      )
      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Щось пішло не так')
      expect(section.getByText('bug')).toBeVisible()
    })
  })
})
