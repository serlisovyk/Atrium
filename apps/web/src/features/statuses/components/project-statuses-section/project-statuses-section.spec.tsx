import {
  fireEvent,
  screen,
  waitFor,
  within,
  type BoundFunctions,
  type queries,
} from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { errorResponse } from '@shared/testing/error-response'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import {
  BACKLOG_STATUS,
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  IN_PROGRESS_STATUS,
  STATUSES,
  TODO_STATUS,
  stubTasksApi,
} from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { stubStatusesApi } from '../../testing'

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

  test('is in the settings of the project after the details and before the labels', async () => {
    stubTasksApi(WORKSPACE, [PROJECT])

    await renderSection()

    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map(({ textContent }) => textContent)

    expect(headings).toEqual([
      'Загальне',
      'Статуси',
      'Мітки',
      'Шаблони',
      'Спринти',
      'Гості',
      'Архів і видалення',
    ])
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

  describe('adding', () => {
    async function openAddDialog() {
      const api = stubStatusesApi(WORKSPACE, [PROJECT])

      const result = await renderSection()

      fireEvent.click(await screen.findByRole('button', { name: 'Додати статус' }))

      return { ...api, ...result, dialog: within(await screen.findByRole('dialog')) }
    }

    test('creates a status from the dialog and lists it last', async () => {
      const { fetchMock, dialog, section } = await openAddDialog()

      expect(dialog.getByRole('heading', { name: 'Новий статус' })).toBeVisible()
      expect(dialog.getByLabelText('Колір')).toHaveValue('gray')
      expect(dialog.getByLabelText('Категорія')).toHaveValue('started')

      fireEvent.change(dialog.getByLabelText('Назва'), { target: { value: ' QA ' } })
      fireEvent.change(dialog.getByLabelText('Колір'), { target: { value: 'pink' } })
      fireEvent.click(dialog.getByRole('button', { name: 'Додати' }))

      const rows = await waitFor(() => {
        const items = section.getAllByRole('listitem')

        expect(items).toHaveLength(5)

        return items
      })

      expect(rows.at(-1)).toHaveTextContent('QA')

      const [post] = fetchMock.mock.calls
        .map(([request]) => request)
        .filter(({ method }) => method === 'POST')

      await expect(post?.json()).resolves.toEqual({
        name: 'QA',
        color: 'pink',
        category: 'started',
      })
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    })

    test('stops a blank name at the field and sends nothing', async () => {
      const { fetchMock, dialog } = await openAddDialog()

      fireEvent.change(dialog.getByLabelText('Назва'), { target: { value: '   ' } })
      fireEvent.click(dialog.getByRole('button', { name: 'Додати' }))

      await waitFor(() => expect(dialog.getByLabelText('Назва')).toBeInvalid())

      expect(
        fetchMock.mock.calls.filter(([{ method }]) => method === 'POST'),
      ).toHaveLength(0)
    })
  })

  describe('editing', () => {
    async function openEditDialog(name: string) {
      const api = stubStatusesApi(WORKSPACE, [PROJECT])

      const result = await renderSection()

      fireEvent.click(
        await screen.findByRole('button', { name: `Змінити статус ${name}` }),
      )

      return { ...api, ...result, dialog: within(await screen.findByRole('dialog')) }
    }

    test('opens with the current values and saves the change', async () => {
      const { fetchMock, dialog, section } = await openEditDialog('In progress')

      expect(dialog.getByRole('heading', { name: 'Змінити статус' })).toBeVisible()
      expect(dialog.getByLabelText('Назва')).toHaveValue('In progress')
      expect(dialog.getByLabelText('Колір')).toHaveValue('yellow')
      expect(dialog.getByLabelText('Категорія')).toHaveValue('started')

      fireEvent.change(dialog.getByLabelText('Назва'), {
        target: { value: 'Doing' },
      })
      fireEvent.click(dialog.getByRole('button', { name: 'Зберегти' }))

      expect(await section.findByText('Doing')).toBeVisible()
      expect(section.queryByText('In progress')).toBeNull()

      const [patch] = fetchMock.mock.calls
        .map(([request]) => request)
        .filter(({ method }) => method === 'PATCH')

      await expect(patch?.json()).resolves.toEqual({
        name: 'Doing',
        color: 'yellow',
        category: 'started',
      })
    })

    test('keeps the dialog open with the message when the last done status loses its category', async () => {
      const { dialog } = await openEditDialog('Done')

      fireEvent.change(dialog.getByLabelText('Категорія'), {
        target: { value: 'canceled' },
      })
      fireEvent.click(dialog.getByRole('button', { name: 'Зберегти' }))

      expect(await dialog.findByRole('alert')).toHaveTextContent(
        'У проєкті має лишитися хоча б один відкритий статус і хоча б один зі статусом «Виконано»',
      )
      expect(screen.getByRole('dialog')).toBeVisible()
    })
  })

  describe('reordering', () => {
    async function renderStatuses() {
      const api = stubStatusesApi(WORKSPACE, [PROJECT])

      const result = await renderSection()

      await result.section.findByText('Backlog')

      return { ...api, ...result }
    }

    function namesOf(section: BoundFunctions<typeof queries>) {
      return section.getAllByRole('listitem').map((row) => {
        return within(row).getAllByText(/./)[0]?.textContent
      })
    }

    async function sentPositions(
      fetchMock: ReturnType<typeof stubStatusesApi>['fetchMock'],
    ) {
      const requests = fetchMock.mock.calls
        .map(([request]) => request)
        .filter(({ url }) => url.endsWith('/position'))

      return Promise.all(requests.map((request) => request.clone().json()))
    }

    test('disables up on the first row and down on the last one', async () => {
      const { section } = await renderStatuses()

      expect(
        section.getByRole('button', { name: 'Підняти статус Backlog' }),
      ).toBeDisabled()
      expect(
        section.getByRole('button', { name: 'Опустити статус Done' }),
      ).toBeDisabled()
      expect(
        section.getByRole('button', { name: 'Підняти статус To do' }),
      ).toBeEnabled()
      expect(
        section.getByRole('button', { name: 'Опустити статус Backlog' }),
      ).toBeEnabled()
    })

    test('moves a status down after the next one', async () => {
      const { fetchMock, section } = await renderStatuses()

      fireEvent.click(section.getByRole('button', { name: 'Опустити статус To do' }))

      await waitFor(() =>
        expect(namesOf(section)).toEqual([
          'Backlog',
          'In progress',
          'To do',
          'Done',
        ]),
      )
      await expect(sentPositions(fetchMock)).resolves.toEqual([
        { afterId: IN_PROGRESS_STATUS.id },
      ])
    })

    test('moves a status up after the one two rows above', async () => {
      const { fetchMock, section } = await renderStatuses()

      fireEvent.click(section.getByRole('button', { name: 'Підняти статус Done' }))

      await waitFor(() =>
        expect(namesOf(section)).toEqual([
          'Backlog',
          'To do',
          'Done',
          'In progress',
        ]),
      )
      await expect(sentPositions(fetchMock)).resolves.toEqual([
        { afterId: TODO_STATUS.id },
      ])
    })

    test('moves the second status to the first place with a null afterId', async () => {
      const { fetchMock, section } = await renderStatuses()

      fireEvent.click(section.getByRole('button', { name: 'Підняти статус To do' }))

      await waitFor(() =>
        expect(namesOf(section)).toEqual([
          'To do',
          'Backlog',
          'In progress',
          'Done',
        ]),
      )
      await expect(sentPositions(fetchMock)).resolves.toEqual([{ afterId: null }])
    })

    test('shows an alert when the move fails', async () => {
      const { fetchMock, section } = await renderStatuses()

      fetchMock.mockImplementationOnce(() =>
        Promise.resolve(errorResponse(500, 'INTERNAL')),
      )
      fireEvent.click(section.getByRole('button', { name: 'Опустити статус To do' }))

      expect(await section.findByRole('alert')).toHaveTextContent(
        'Щось пішло не так',
      )
    })

    test('ignores a second move until the first one is saved', async () => {
      const { fetchMock, section } = await renderStatuses()

      const release = holdRequests(
        fetchMock,
        `${STATUSES_PATH}/${TODO_STATUS.id}/position`,
      )

      fireEvent.click(section.getByRole('button', { name: 'Опустити статус To do' }))

      await waitFor(async () =>
        expect(await sentPositions(fetchMock)).toHaveLength(1),
      )

      fireEvent.click(section.getByRole('button', { name: 'Підняти статус Done' }))

      release()

      await waitFor(() =>
        expect(namesOf(section)).toEqual([
          'Backlog',
          'In progress',
          'To do',
          'Done',
        ]),
      )
      await expect(sentPositions(fetchMock)).resolves.toHaveLength(1)
    })
  })

  describe('deleting', () => {
    async function openDeleteDialog(name: string) {
      const api = stubStatusesApi(WORKSPACE, [PROJECT], {
        tasks: [FOOTER_TASK, CONTACT_TASK],
      })

      const result = await renderSection()

      fireEvent.click(
        await screen.findByRole('button', { name: `Видалити статус ${name}` }),
      )

      return { ...api, ...result, dialog: within(await screen.findByRole('dialog')) }
    }

    function getDeletes(fetchMock: ReturnType<typeof stubStatusesApi>['fetchMock']) {
      return fetchMock.mock.calls
        .map(([request]) => request)
        .filter(({ method }) => method === 'DELETE')
    }

    test('deletes a status without tasks right away', async () => {
      const { fetchMock, dialog, section } = await openDeleteDialog('Backlog')

      expect(dialog.getByRole('heading', { name: 'Видалити статус?' })).toBeVisible()
      expect(await dialog.findByText(/Статус «Backlog» буде видалено/)).toBeVisible()
      expect(dialog.queryByLabelText('Перенести задачі до')).toBeNull()

      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      await waitFor(() => expect(section.queryByText('Backlog')).toBeNull())

      const [request] = getDeletes(fetchMock)

      expect(new URL(request?.url ?? '').search).toBe('')
    })

    test('asks where to move the tasks and sends the chosen status', async () => {
      const { fetchMock, dialog, section } = await openDeleteDialog('To do')

      const select = await dialog.findByLabelText('Перенести задачі до')

      expect(dialog.getByText(/Задач у статусі: 2/)).toBeVisible()
      expect(
        within(select)
          .getAllByRole('option')
          .map(({ textContent }) => textContent),
      ).toEqual(['Backlog', 'In progress', 'Done'])
      expect(select).toHaveValue(BACKLOG_STATUS.id)

      fireEvent.change(select, { target: { value: DONE_STATUS.id } })
      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      await waitFor(() => expect(section.queryByText('To do')).toBeNull())

      const [request] = getDeletes(fetchMock)

      expect(new URL(request?.url ?? '').searchParams.get('moveTo')).toBe(
        DONE_STATUS.id,
      )
    })

    test('keeps the dialog open with the message when the last done status is deleted', async () => {
      const { dialog } = await openDeleteDialog('Done')

      await dialog.findByText(/Статус «Done» буде видалено/)
      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      expect(await dialog.findByRole('alert')).toHaveTextContent(
        'У проєкті має лишитися хоча б один відкритий статус і хоча б один зі статусом «Виконано»',
      )
      expect(screen.getByRole('dialog')).toBeVisible()
    })

    test('sends nothing when the dialog is closed', async () => {
      const { fetchMock, dialog } = await openDeleteDialog('Backlog')

      fireEvent.click(dialog.getByRole('button', { name: 'Закрити' }))

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

      expect(getDeletes(fetchMock)).toHaveLength(0)
    })

    test('shows a load error in the dialog when the tasks do not load', async () => {
      const api = stubStatusesApi(WORKSPACE, [PROJECT])

      const { section } = await renderSection()

      api.failTasks(true)
      fireEvent.click(
        await section.findByRole('button', { name: 'Видалити статус Backlog' }),
      )

      expect(
        await within(await screen.findByRole('dialog')).findByText(
          'Не вдалося завантажити задачі проєкту',
        ),
      ).toBeVisible()
    })
  })
})
