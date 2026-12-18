import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { readRecentTasks } from '@shared/recent-tasks'
import { countRequests } from '@shared/testing/count-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { AUTH_RESPONSE } from '@features/auth/testing'
import {
  SAVED_TASK_ITEM,
  createSavedApi,
  stubSavedAlongside,
} from '@features/saved/testing'
import { createWatchApi, stubWatchAlongside } from '@features/watching/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  CONTACT_TASK,
  FOOTER_TASK,
  SUBTASK,
  TASKS,
  stubTasksApi,
} from '../../testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const TASK_URL = `${PROJECT_URL}/tasks/1`

const TASK_DIALOG = { name: 'WEB-1' }

const TASKS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks'

async function renderTask(url = TASK_URL) {
  stubTasksApi(WORKSPACE, [PROJECT, ARCHIVED_PROJECT], { tasks: TASKS })

  return renderRoute(url)
}

async function renderSavedTask(saved: ReturnType<typeof createSavedApi>) {
  const { fetchMock } = stubTasksApi(WORKSPACE, [PROJECT], {
    tasks: TASKS,
    isTaskSaved: saved.isTaskSaved,
  })

  const savedFetchMock = stubSavedAlongside(fetchMock, saved)

  await renderRoute(TASK_URL)

  const dialog = await screen.findByRole('dialog', TASK_DIALOG)

  return { dialog: within(dialog), fetchMock: savedFetchMock }
}

async function renderWatchedTask(
  watch: ReturnType<typeof createWatchApi>,
  { url = TASK_URL, project = PROJECT, key = 'WEB-1' } = {},
) {
  const { fetchMock } = stubTasksApi(WORKSPACE, [project], {
    tasks: [{ ...FOOTER_TASK, key }],
    getWatch: watch.getWatch,
  })

  const watchFetchMock = stubWatchAlongside(fetchMock, watch)

  await renderRoute(url)

  const dialog = await screen.findByRole('dialog', { name: key })

  return { dialog: within(dialog), fetchMock: watchFetchMock }
}

describe('TaskDialog', () => {
  beforeEach(() => stubMatchMedia(true))

  afterEach(() => localStorage.clear())

  test('opens by a direct link over the project page', async () => {
    await renderTask()

    const dialog = await screen.findByRole('dialog', TASK_DIALOG)

    expect(await within(dialog).findByLabelText('Назва')).toHaveValue(
      'Draw the footer',
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Website' })).toBeVisible()
    expect(
      await screen.findByRole('heading', { level: 2, name: 'To do' }),
    ).toBeVisible()
  })

  test('records the task it shows as a recent one of the person', async () => {
    await renderTask()

    await within(await screen.findByRole('dialog', TASK_DIALOG)).findByLabelText(
      'Назва',
    )

    await waitFor(() => {
      expect(readRecentTasks(AUTH_RESPONSE.user.id)).toMatchObject([
        {
          workspaceSlug: 'ada-lab',
          projectKey: 'WEB',
          number: 1,
          title: 'Draw the footer',
        },
      ])
    })
  })

  test('is a wide dialog', async () => {
    await renderTask()

    expect(await screen.findByRole('dialog', TASK_DIALOG)).toHaveAttribute(
      'data-size',
      'wide',
    )
  })

  test('has the task key and the close button in its header', async () => {
    await renderTask()

    const dialog = await screen.findByRole('dialog', TASK_DIALOG)

    const header = within(dialog)
      .getByRole('heading', { level: 2 })
      .closest('header')

    if (!header) throw new Error('No header')

    expect(within(header).getByText('WEB-1')).toBeVisible()
    expect(within(header).getByRole('button', { name: 'Закрити' })).toBeVisible()
    expect(within(header).queryByRole('link')).toBeNull()
  })

  test('links a subtask to its parent in the header', async () => {
    stubTasksApi(WORKSPACE, [PROJECT], { tasks: [FOOTER_TASK, SUBTASK] })

    await renderRoute(`${PROJECT_URL}/tasks/${SUBTASK.number}`)

    const dialog = await screen.findByRole('dialog', { name: 'WEB-5' })

    const header = within(dialog)
      .getByRole('heading', { level: 2 })
      .closest('header')

    if (!header) throw new Error('No header')

    expect(
      await within(header).findByRole('link', {
        name: 'Підзадача задачі WEB-1: Draw the footer',
      }),
    ).toHaveAttribute('href', TASK_URL)
  })

  test('focuses the body, not the title, when it opens from the list', async () => {
    await renderTask(PROJECT_URL)

    fireEvent.click(await screen.findByRole('link', { name: /Draw the footer/ }))

    const dialog = await screen.findByRole('dialog', TASK_DIALOG)

    const title = await within(dialog).findByLabelText('Назва')

    expect(title).not.toHaveFocus()
    expect(document.activeElement).toHaveAttribute('data-autofocus')
  })

  test('is a link in every row of the list', async () => {
    await renderTask(PROJECT_URL)

    const row = (await screen.findByText('Write the contact page')).closest('li')

    if (!row) throw new Error('No row')

    expect(
      within(row).getByRole('link', { name: /Write the contact page/ }),
    ).toHaveAttribute('href', `${PROJECT_URL}/tasks/${CONTACT_TASK.number}`)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  test('opens from a row and closes with the close button', async () => {
    const { router } = await renderTask(PROJECT_URL)

    fireEvent.click(await screen.findByRole('link', { name: /Draw the footer/ }))

    expect(await screen.findByRole('dialog', TASK_DIALOG)).toBeVisible()
    expect(router.state.location.pathname).toBe(TASK_URL)

    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(router.state.location.pathname).toBe(PROJECT_URL)
  })

  test('closes on Escape and the page stays', async () => {
    const { router } = await renderTask(PROJECT_URL)

    fireEvent.click(await screen.findByRole('link', { name: /Draw the footer/ }))

    const dialog = await screen.findByRole('dialog', TASK_DIALOG)

    act(() => (dialog as HTMLDialogElement).close())

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(router.state.location.pathname).toBe(PROJECT_URL)
    expect(screen.getByRole('heading', { level: 1, name: 'Website' })).toBeVisible()
  })

  test('closes on the back of the browser', async () => {
    const { router } = await renderTask(PROJECT_URL)

    const row = await screen.findByRole('link', { name: /Draw the footer/ })

    row.focus()
    fireEvent.click(row)

    await screen.findByRole('dialog', TASK_DIALOG)
    ;(await screen.findByLabelText('Назва')).focus()

    act(() => router.history.back())

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(router.state.location.pathname).toBe(PROJECT_URL)
    expect(row).toHaveFocus()
  })

  test('replaces the address with the project page when there is no history', async () => {
    const { router } = await renderTask()

    await screen.findByRole('dialog', TASK_DIALOG)

    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(router.state.location.pathname).toBe(PROJECT_URL)
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      'Website',
    )
  })

  test.each([
    ['an unknown number', '99'],
    ['not a number', 'x'],
  ])('says the task was not found for %s', async (_name, number) => {
    await renderTask(`${PROJECT_URL}/tasks/${number}`)

    const dialog = await screen.findByRole('dialog')

    expect(await within(dialog).findByText('Задачу не знайдено')).toBeVisible()
  })

  test('shows an error with a retry when the tasks fail to load', async () => {
    const api = stubTasksApi(WORKSPACE, [PROJECT], { tasks: [FOOTER_TASK] })

    api.failTasks(true)

    await renderRoute(TASK_URL)

    const dialog = await screen.findByRole('dialog')

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Не вдалося завантажити задачі',
    )
  })
  describe('the star', () => {
    test('saves the task: it is pressed at once and stays pressed after the refresh', async () => {
      const saved = createSavedApi()
      const { dialog, fetchMock } = await renderSavedTask(saved)

      const star = await dialog.findByRole('button', { name: 'Зберегти' })

      expect(star).toHaveAttribute('aria-pressed', 'false')

      const loaded = countRequests(fetchMock, TASKS_PATH)

      fireEvent.click(star)

      expect(
        await dialog.findByRole('button', { name: 'Прибрати зі збереженого' }),
      ).toHaveAttribute('aria-pressed', 'true')
      await waitFor(() =>
        expect(countRequests(fetchMock, TASKS_PATH)).toBeGreaterThan(loaded),
      )

      expect(saved.writes).toEqual([`PUT tasks/${FOOTER_TASK.id}`])
      expect(
        dialog.getByRole('button', { name: 'Прибрати зі збереженого' }),
      ).toHaveAttribute('aria-pressed', 'true')
    })

    test('removes a saved task on the second press', async () => {
      const saved = createSavedApi()
      const { dialog } = await renderSavedTask(saved)

      fireEvent.click(await dialog.findByRole('button', { name: 'Зберегти' }))
      fireEvent.click(
        await dialog.findByRole('button', { name: 'Прибрати зі збереженого' }),
      )

      expect(
        await dialog.findByRole('button', { name: 'Зберегти' }),
      ).toHaveAttribute('aria-pressed', 'false')
      await waitFor(() => expect(saved.writes).toHaveLength(2))
      expect(saved.writes[1]).toBe(`DELETE tasks/${FOOTER_TASK.id}`)
    })

    test('shows a task that was saved before as pressed', async () => {
      const saved = createSavedApi([SAVED_TASK_ITEM])
      const { dialog } = await renderSavedTask(saved)

      expect(
        await dialog.findByRole('button', { name: 'Прибрати зі збереженого' }),
      ).toHaveAttribute('aria-pressed', 'true')
    })

    test('flips back and shows a toast when the server fails', async () => {
      const saved = createSavedApi()
      const { dialog } = await renderSavedTask(saved)

      saved.failWrites(true)

      fireEvent.click(await dialog.findByRole('button', { name: 'Зберегти' }))

      expect(await screen.findByText('Не вдалося зберегти')).toBeVisible()
      expect(
        await dialog.findByRole('button', { name: 'Зберегти' }),
      ).toHaveAttribute('aria-pressed', 'false')
    })

    test('flips back and shows a toast when removing fails', async () => {
      const saved = createSavedApi([SAVED_TASK_ITEM])
      const { dialog } = await renderSavedTask(saved)

      saved.failWrites(true)

      fireEvent.click(
        await dialog.findByRole('button', { name: 'Прибрати зі збереженого' }),
      )

      expect(
        await screen.findByText('Не вдалося прибрати зі збереженого'),
      ).toBeVisible()
      expect(
        await dialog.findByRole('button', { name: 'Прибрати зі збереженого' }),
      ).toHaveAttribute('aria-pressed', 'true')
    })
  })

  describe('the watch button', () => {
    test('watches the task: it is pressed at once, the count grows and stays after the refresh', async () => {
      const watch = createWatchApi({ others: 1 })
      const { dialog, fetchMock } = await renderWatchedTask(watch)

      const button = await dialog.findByRole('button', {
        name: 'Стежити, 1 спостерігач',
      })

      expect(button).toHaveAttribute('aria-pressed', 'false')

      const loaded = countRequests(fetchMock, TASKS_PATH)

      fireEvent.click(button)

      expect(
        await dialog.findByRole('button', { name: 'Не стежити, 2 спостерігачі' }),
      ).toHaveAttribute('aria-pressed', 'true')
      await waitFor(() =>
        expect(countRequests(fetchMock, TASKS_PATH)).toBeGreaterThan(loaded),
      )

      expect(watch.writes).toEqual(['PUT WEB-1'])
      expect(
        dialog.getByRole('button', { name: 'Не стежити, 2 спостерігачі' }),
      ).toHaveAttribute('aria-pressed', 'true')
    })

    test('stops watching on the second press', async () => {
      const watch = createWatchApi({ watching: ['WEB-1'], others: 1 })
      const { dialog } = await renderWatchedTask(watch)

      fireEvent.click(
        await dialog.findByRole('button', { name: 'Не стежити, 2 спостерігачі' }),
      )

      expect(
        await dialog.findByRole('button', { name: 'Стежити, 1 спостерігач' }),
      ).toHaveAttribute('aria-pressed', 'false')
      await waitFor(() => expect(watch.writes).toEqual(['DELETE WEB-1']))
    })

    test('has no count in its name while nobody watches', async () => {
      const { dialog } = await renderWatchedTask(createWatchApi())

      expect(await dialog.findByRole('button', { name: 'Стежити' })).toHaveAttribute(
        'aria-pressed',
        'false',
      )
    })

    test('flips back and shows a toast when watching fails', async () => {
      const watch = createWatchApi({ others: 1 })
      const { dialog } = await renderWatchedTask(watch)

      watch.failWrites(true)

      fireEvent.click(
        await dialog.findByRole('button', { name: 'Стежити, 1 спостерігач' }),
      )

      expect(await screen.findByText('Не вдалося почати стежити')).toBeVisible()
      expect(
        await dialog.findByRole('button', { name: 'Стежити, 1 спостерігач' }),
      ).toHaveAttribute('aria-pressed', 'false')
    })

    test('flips back and shows a toast when unwatching fails', async () => {
      const watch = createWatchApi({ watching: ['WEB-1'] })
      const { dialog } = await renderWatchedTask(watch)

      watch.failWrites(true)

      fireEvent.click(
        await dialog.findByRole('button', { name: 'Не стежити, 1 спостерігач' }),
      )

      expect(await screen.findByText('Не вдалося припинити стежити')).toBeVisible()
      expect(
        await dialog.findByRole('button', { name: 'Не стежити, 1 спостерігач' }),
      ).toHaveAttribute('aria-pressed', 'true')
    })

    test('works in an archived project', async () => {
      const watch = createWatchApi()
      const { dialog } = await renderWatchedTask(watch, {
        url: '/workspaces/ada-lab/projects/OLD/tasks/1',
        project: ARCHIVED_PROJECT,
        key: 'OLD-1',
      })

      fireEvent.click(await dialog.findByRole('button', { name: 'Стежити' }))

      expect(
        await dialog.findByRole('button', { name: 'Не стежити, 1 спостерігач' }),
      ).toHaveAttribute('aria-pressed', 'true')
      await waitFor(() => expect(watch.writes).toEqual(['PUT OLD-1']))
    })
  })
})
