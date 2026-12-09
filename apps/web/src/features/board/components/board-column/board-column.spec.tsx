import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fillField } from '@shared/testing/fill-field'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import {
  FOOTER_TASK,
  IN_PROGRESS_STATUS,
  TODO_STATUS,
  stubTasksApi,
} from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const NEW_TASK = { name: 'Нова задача' }

async function renderBoard(role: WorkspaceRole = 'member', url = PROJECT_URL) {
  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    tasks: [FOOTER_TASK],
  })

  const result = await renderRoute(url)

  await screen.findByRole('heading', { level: 2, name: 'Backlog' })

  return { ...api, ...result }
}

function addButton(status: string) {
  return screen.getByRole('button', { name: `Додати задачу: ${status}` })
}

async function findColumn(name: string) {
  const heading = await screen.findByRole('heading', { level: 2, name })

  const column = heading.closest('section')

  if (!column) throw new Error(`No column ${name}`)

  return within(column)
}

async function openDialog() {
  return within(await screen.findByRole('dialog', NEW_TASK))
}

describe('BoardColumn', () => {
  beforeEach(() => stubMatchMedia(true))

  test.each(['owner', 'admin', 'member'] as const)(
    'has a button to add a task to every column for a %s',
    async (role) => {
      await renderBoard(role)

      for (const status of ['Backlog', 'To do', 'In progress', 'Done']) {
        expect(addButton(status)).toBeVisible()
      }
    },
  )

  test('has none for a guest', async () => {
    await renderBoard('guest')

    expect(screen.queryByRole('button', { name: /Додати задачу/ })).toBeNull()
  })

  test('has none in an archived project', async () => {
    await renderBoard('owner', '/workspaces/ada-lab/projects/OLD')

    expect(screen.queryByRole('button', { name: /Додати задачу/ })).toBeNull()
  })

  test('opens the create dialog with the status of its column', async () => {
    await renderBoard()

    fireEvent.click(addButton('In progress'))

    const dialog = await openDialog()

    expect(dialog.getByLabelText('Статус')).toHaveValue(IN_PROGRESS_STATUS.id)
  })

  test('shows the form of the dialog at once, with the title in focus', async () => {
    await renderBoard()

    fireEvent.click(addButton('To do'))

    const dialog = await openDialog()

    expect(dialog.queryByRole('status')).toBeNull()
    expect(dialog.getByLabelText('Статус')).toHaveValue(TODO_STATUS.id)
    await waitFor(() => expect(dialog.getByLabelText('Назва')).toHaveFocus())
  })

  test('puts the new task at the end of that column', async () => {
    const { fetchMock } = await renderBoard()

    fireEvent.click(addButton('In progress'))

    const dialog = await openDialog()

    fillField('Назва', 'Review the menu')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    const column = await findColumn('In progress')

    expect(
      await column.findByRole('link', { name: 'Review the menu' }),
    ).toBeVisible()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    const post = fetchMock.mock.calls
      .map(([request]) => request)
      .find((request) => request.method === 'POST')

    expect(await post?.clone().json()).toMatchObject({
      statusId: IN_PROGRESS_STATUS.id,
    })
  })

  test('leaves the header button on the default status after a column button', async () => {
    await renderBoard()

    fireEvent.click(addButton('In progress'))
    await openDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    fireEvent.click(screen.getByRole('button', NEW_TASK))

    const dialog = await openDialog()

    expect(dialog.getByLabelText('Статус')).toHaveValue(TODO_STATUS.id)
  })
})
