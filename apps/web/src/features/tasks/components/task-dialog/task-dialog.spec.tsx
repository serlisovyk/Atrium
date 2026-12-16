import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { readRecentTasks } from '@shared/recent-tasks'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { AUTH_RESPONSE } from '@features/auth/testing'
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

async function renderTask(url = TASK_URL) {
  stubTasksApi(WORKSPACE, [PROJECT, ARCHIVED_PROJECT], { tasks: TASKS })

  return renderRoute(url)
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
})
