import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { Task, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { OWNER_MEMBER } from '@features/members/testing'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { CONTACT_TASK, FOOTER_TASK, SUBTASK, stubTasksApi } from '../../testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const DELETE = { name: 'Видалити задачу' }

const CONFIRM = { name: 'Видалити задачу?' }

interface RenderTaskOptions {
  role?: WorkspaceRole
  url?: string
  tasks?: readonly Task[]
}

async function renderTask({
  role = 'owner',
  url = `${PROJECT_URL}/tasks/1`,
  tasks = [FOOTER_TASK, CONTACT_TASK],
}: RenderTaskOptions = {}) {
  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    tasks,
  })

  const result = await renderRoute(url)

  const dialog = within(await screen.findByRole('dialog'))

  await dialog.findByLabelText('Назва')

  return { ...api, ...result, dialog }
}

describe('DeleteTaskButton', () => {
  beforeEach(() => stubMatchMedia(true))

  test('asks for a confirmation before it deletes', async () => {
    const { dialog, fetchMock } = await renderTask()

    fireEvent.click(dialog.getByRole('button', DELETE))

    const confirm = within(await screen.findByRole('dialog', CONFIRM))

    expect(confirm.getByText('Задачу WEB-1 буде видалено назавжди.')).toBeVisible()
    expect(fetchMock.mock.calls.some(([{ method }]) => method === 'DELETE')).toBe(
      false,
    )
  })

  test('keeps the task when the confirmation is cancelled', async () => {
    const { dialog, router } = await renderTask()

    fireEvent.click(dialog.getByRole('button', DELETE))

    fireEvent.click(
      within(await screen.findByRole('dialog', CONFIRM)).getByRole('button', {
        name: 'Скасувати',
      }),
    )

    await waitFor(() => expect(screen.queryByRole('dialog', CONFIRM)).toBeNull())
    expect(router.state.location.pathname).toBe(`${PROJECT_URL}/tasks/1`)
    expect(dialog.getByLabelText('Назва')).toHaveValue('Draw the footer')
  })

  test('deletes the task, closes the dialog and drops the row', async () => {
    const { dialog, router, fetchMock } = await renderTask()

    fireEvent.click(dialog.getByRole('button', DELETE))

    fireEvent.click(
      within(await screen.findByRole('dialog', CONFIRM)).getByRole('button', {
        name: 'Видалити',
      }),
    )

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(router.state.location.pathname).toBe(PROJECT_URL)
    expect(await screen.findByText('Write the contact page')).toBeVisible()
    expect(screen.queryByText('Draw the footer')).toBeNull()
    expect(
      fetchMock.mock.calls.filter(([{ method }]) => method === 'DELETE'),
    ).toHaveLength(1)
  })

  test('closes the dialog even when the slower refetches of the task land after the list', async () => {
    const { dialog, router, fetchMock } = await renderTask()

    const answer = fetchMock.getMockImplementation()

    fetchMock.mockImplementation(async (request) => {
      const { pathname } = new URL(request.url)

      if (pathname.endsWith('/feed') || pathname.endsWith('/time-entries')) {
        await new Promise((resolve) => setTimeout(resolve, 150))
      }

      return answer?.(request) ?? Promise.reject(new Error('no answer'))
    })

    fireEvent.click(dialog.getByRole('button', DELETE))
    fireEvent.click(
      within(await screen.findByRole('dialog', CONFIRM)).getByRole('button', {
        name: 'Видалити',
      }),
    )

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(router.state.location.pathname).toBe(PROJECT_URL)
  })

  test('warns that the subtasks go with the task', async () => {
    const { dialog } = await renderTask({ tasks: [FOOTER_TASK, SUBTASK] })

    fireEvent.click(dialog.getByRole('button', DELETE))

    const confirm = within(await screen.findByRole('dialog', CONFIRM))

    expect(
      confirm.getByText('Задачу WEB-1 і її підзадачі (1) буде видалено назавжди.'),
    ).toBeVisible()
  })

  test('shows an error and keeps the dialog when the server fails', async () => {
    const { dialog, failRemove } = await renderTask()

    failRemove(true)
    fireEvent.click(dialog.getByRole('button', DELETE))

    fireEvent.click(
      within(await screen.findByRole('dialog', CONFIRM)).getByRole('button', {
        name: 'Видалити',
      }),
    )

    expect(await dialog.findByText('Не вдалося видалити задачу')).toBeVisible()
    expect(dialog.getByLabelText('Назва')).toHaveValue('Draw the footer')
  })

  test.each(['owner', 'admin'] as const)('is offered to an %s', async (role) => {
    const { dialog } = await renderTask({ role })

    expect(dialog.getByRole('button', DELETE)).toBeVisible()
  })

  test('is offered to a member only for the tasks they created', async () => {
    const { dialog } = await renderTask({ role: 'member' })

    expect(dialog.queryByRole('button', DELETE)).toBeNull()
  })

  test('is offered to a member for their own task', async () => {
    const { dialog } = await renderTask({
      role: 'member',
      tasks: [{ ...FOOTER_TASK, creatorId: OWNER_MEMBER.userId }],
    })

    expect(dialog.getByRole('button', DELETE)).toBeVisible()
  })

  test('is not offered to a guest', async () => {
    const { dialog } = await renderTask({
      role: 'guest',
      tasks: [{ ...FOOTER_TASK, creatorId: OWNER_MEMBER.userId }],
    })

    expect(dialog.queryByRole('button', DELETE)).toBeNull()
  })

  test('is not offered in an archived project', async () => {
    const { dialog } = await renderTask({
      url: '/workspaces/ada-lab/projects/OLD/tasks/1',
      tasks: [{ ...FOOTER_TASK, key: 'OLD-1' }],
    })

    expect(dialog.queryByRole('button', DELETE)).toBeNull()
  })
})
