import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { Task, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fillField } from '@shared/testing/fill-field'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  DONE_SUBTASK,
  FOOTER_TASK,
  SUBTASK,
  TODO_STATUS,
  stubTasksApi,
} from '../../testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const PARENT_TASK = { ...FOOTER_TASK, subtaskProgress: { done: 1, total: 2 } }

const WITH_SUBTASKS = [PARENT_TASK, SUBTASK, DONE_SUBTASK]

const ADD_SUBTASK = { name: 'Додати підзадачу' }

interface RenderTaskOptions {
  role?: WorkspaceRole
  url?: string
  tasks?: readonly Task[]
}

async function renderTask({
  role = 'member',
  url = `${PROJECT_URL}/tasks/1`,
  tasks = WITH_SUBTASKS,
}: RenderTaskOptions = {}) {
  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    tasks,
  })

  const result = await renderRoute(url)

  const dialog = within(await screen.findByRole('dialog'))

  await dialog.findByLabelText('Назва')

  return { ...api, ...result, dialog }
}

describe('TaskSubtasks', () => {
  beforeEach(() => stubMatchMedia(true))

  test('lists the subtasks with the progress', async () => {
    const { dialog } = await renderTask()

    expect(
      dialog.getByRole('heading', { level: 3, name: 'Підзадачі' }),
    ).toBeVisible()
    expect(dialog.getByText('1 з 2')).toBeVisible()

    const list = within(dialog.getByRole('list', { name: 'Підзадачі' }))

    expect(list.getAllByRole('listitem')).toHaveLength(2)
    expect(list.getByRole('link', { name: /Sketch the links/ })).toHaveAttribute(
      'href',
      `${PROJECT_URL}/tasks/5`,
    )
    expect(list.getByText('WEB-5')).toBeVisible()
    expect(list.getByText('Done')).toBeVisible()
  })

  test('shows no progress for a task without subtasks', async () => {
    const { dialog } = await renderTask({ tasks: [FOOTER_TASK] })

    expect(
      dialog.getByRole('heading', { level: 3, name: 'Підзадачі' }),
    ).toBeVisible()
    expect(dialog.queryByText(/ з /)).toBeNull()
    expect(dialog.queryByRole('list', { name: 'Підзадачі' })).toBeNull()
  })

  test('adds a subtask in the default status of the project', async () => {
    const { dialog, fetchMock } = await renderTask()

    fillField('Нова підзадача', ' Check the footer ')
    fireEvent.click(dialog.getByRole('button', ADD_SUBTASK))

    expect(
      await dialog.findByRole('link', { name: /Check the footer/ }),
    ).toBeVisible()
    expect(dialog.getByText('1 з 3')).toBeVisible()
    expect(dialog.getByLabelText('Нова підзадача')).toHaveValue('')

    const [request] = fetchMock.mock.calls
      .map(([call]) => call)
      .filter(({ method }) => method === 'POST')

    await expect(request?.clone().json()).resolves.toMatchObject({
      title: 'Check the footer',
      parentId: FOOTER_TASK.id,
      statusId: TODO_STATUS.id,
    })
  })

  test('clears the title and keeps the focus in it after a subtask is added', async () => {
    const { dialog } = await renderTask()

    const title = dialog.getByLabelText('Нова підзадача')

    title.focus()
    fillField('Нова підзадача', 'Check the footer')
    fireEvent.submit(title)

    await dialog.findByRole('link', { name: /Check the footer/ })

    await waitFor(() =>
      expect(dialog.getByLabelText('Нова підзадача')).toHaveValue(''),
    )

    expect(dialog.getByLabelText('Нова підзадача')).toHaveFocus()
  })

  test('requires a title for a subtask and sends nothing', async () => {
    const { dialog, fetchMock } = await renderTask()

    fireEvent.click(dialog.getByRole('button', ADD_SUBTASK))

    expect(await dialog.findByText("Обов'язкове поле")).toBeVisible()
    expect(fetchMock.mock.calls.some(([{ method }]) => method === 'POST')).toBe(
      false,
    )
  })

  test('goes to a subtask and back to its parent', async () => {
    const { router, dialog } = await renderTask()

    fireEvent.click(dialog.getByRole('link', { name: /Sketch the links/ }))

    expect(await screen.findByRole('dialog', { name: 'WEB-5' })).toBeVisible()
    expect(router.state.location.pathname).toBe(`${PROJECT_URL}/tasks/5`)

    const subtaskDialog = within(screen.getByRole('dialog', { name: 'WEB-5' }))

    expect(subtaskDialog.getByLabelText('Назва')).toHaveValue('Sketch the links')

    fireEvent.click(
      subtaskDialog.getByRole('link', {
        name: 'Підзадача задачі WEB-1: Draw the footer',
      }),
    )

    expect(await screen.findByRole('dialog', { name: 'WEB-1' })).toBeVisible()
    expect(router.state.location.pathname).toBe(`${PROJECT_URL}/tasks/1`)
  })

  test('has no subtasks block and no parent link of its own on a subtask', async () => {
    const { dialog } = await renderTask({ url: `${PROJECT_URL}/tasks/5` })

    expect(dialog.queryByRole('heading', { name: 'Підзадачі' })).toBeNull()
    expect(dialog.queryByRole('button', ADD_SUBTASK)).toBeNull()
    expect(
      dialog.getByRole('link', { name: 'Підзадача задачі WEB-1: Draw the footer' }),
    ).toBeVisible()
  })

  test('closes on the back of the browser from a subtask opened by a link', async () => {
    stubTasksApi(WORKSPACE, [PROJECT], { tasks: WITH_SUBTASKS })

    const { router } = await renderRoute(PROJECT_URL)

    fireEvent.click(await screen.findByRole('link', { name: /Draw the footer/ }))

    const dialog = within(await screen.findByRole('dialog', { name: 'WEB-1' }))

    fireEvent.click(await dialog.findByRole('link', { name: /Sketch the links/ }))

    await screen.findByRole('dialog', { name: 'WEB-5' })

    act(() => router.history.back())

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(router.state.location.pathname).toBe(PROJECT_URL)
  })

  test('offers a guest no form to add a subtask', async () => {
    const { dialog } = await renderTask({ role: 'guest' })

    expect(dialog.getByRole('link', { name: /Sketch the links/ })).toBeVisible()
    expect(dialog.queryByRole('button', ADD_SUBTASK)).toBeNull()
  })

  test('offers no form to add a subtask in an archived project', async () => {
    const { dialog } = await renderTask({
      role: 'owner',
      url: '/workspaces/ada-lab/projects/OLD/tasks/1',
      tasks: [{ ...FOOTER_TASK, key: 'OLD-1' }],
    })

    expect(dialog.queryByRole('button', ADD_SUBTASK)).toBeNull()
  })
})
