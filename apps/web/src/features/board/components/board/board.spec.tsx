import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { Task } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import {
  CONTACT_TASK,
  FOOTER_TASK,
  IDEA_TASK,
  MENU_TASK,
  stubTasksApi,
} from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

function renderBoard(tasks: readonly Task[] = []) {
  const api = stubTasksApi(WORKSPACE, [PROJECT], { tasks })

  return { ...api, rendered: renderRoute(PROJECT_URL) }
}

async function findColumn(name: string) {
  const heading = await screen.findByRole('heading', { level: 2, name })

  const column = heading.closest('section')

  if (!column) throw new Error(`No column ${name}`)

  return within(column)
}

describe('Board', () => {
  beforeEach(() => stubMatchMedia(true))

  test('shows a column for every status in the order of the statuses', async () => {
    const { rendered } = renderBoard([FOOTER_TASK])

    await rendered

    await screen.findByRole('heading', { level: 2, name: 'Backlog' })

    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(['Backlog', 'To do', 'In progress', 'Done'])
  })

  test('shows the columns of a project without tasks', async () => {
    await renderBoard().rendered

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Done' }),
    ).toBeVisible()
    expect(screen.getAllByText('Немає задач')).toHaveLength(4)
  })

  test('puts a card in the column of its status, in the order of the answer', async () => {
    await renderBoard([CONTACT_TASK, MENU_TASK, FOOTER_TASK, IDEA_TASK]).rendered

    const todo = await findColumn('To do')

    expect(todo.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Write the contact page',
      'Draw the footer',
    ])
    expect(
      (await findColumn('In progress')).getByRole('link', { name: 'Fix the menu' }),
    ).toBeVisible()
    expect((await findColumn('Done')).getByText('Немає задач')).toBeVisible()
  })

  test('counts the cards of a column', async () => {
    await renderBoard([CONTACT_TASK, FOOTER_TASK]).rendered

    const todo = await findColumn('To do')

    expect(todo.getByText('2')).toBeVisible()
  })

  test('shows the board of an archived project', async () => {
    stubTasksApi(WORKSPACE, [ARCHIVED_PROJECT], {
      tasks: [{ ...FOOTER_TASK, key: 'OLD-1' }],
    })

    await renderRoute('/workspaces/ada-lab/projects/OLD')

    expect(
      await (
        await findColumn('To do')
      ).findByRole('link', { name: 'Draw the footer' }),
    ).toBeVisible()
  })

  test('shows placeholders while the board loads', async () => {
    const { holdBoard, rendered } = renderBoard([FOOTER_TASK])

    const release = holdBoard()

    await rendered

    expect(
      await screen.findByRole('status', { name: 'Завантаження задач' }),
    ).toBeVisible()
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull()

    release()

    expect(
      await screen.findByRole('heading', { level: 2, name: 'To do' }),
    ).toBeVisible()
    expect(screen.queryByRole('status', { name: 'Завантаження задач' })).toBeNull()
  })

  test('shows an error with a retry when the board fails', async () => {
    const { failTasks, rendered } = renderBoard([FOOTER_TASK])

    failTasks(true)

    await rendered

    expect(await screen.findByText('Не вдалося завантажити задачі')).toBeVisible()

    failTasks(false)
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 2, name: 'To do' })).toBeVisible(),
    )
  })
})
