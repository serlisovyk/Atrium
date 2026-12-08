import { fireEvent, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { CONTACT_TASK, FOOTER_TASK, TASKS, stubTasksApi } from '../../testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const TASKS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks'

async function renderList(url = PROJECT_URL) {
  return renderRoute(url)
}

function rowOf(title: string) {
  const row = screen.getByText(title).closest('li')

  if (!row) throw new Error(`No row of ${title}`)

  return within(row)
}

describe('TaskList', () => {
  beforeEach(() => stubMatchMedia(true))

  test('groups the tasks by status in the order of the statuses, the newest last', async () => {
    stubTasksApi(WORKSPACE, [PROJECT], { tasks: TASKS })

    await renderList()

    const headings = await screen.findAllByRole('heading', { level: 2 })

    expect(headings.map(({ textContent }) => textContent)).toEqual([
      'Backlog',
      'To do',
      'In progress',
    ])

    const titles = [
      'An old idea',
      'Draw the footer',
      'Write the contact page',
      'Fix the menu',
    ].map((title) => screen.getByText(title))

    for (const [index, title] of titles.entries()) {
      const next = titles[index + 1]

      if (!next) continue

      expect(title.compareDocumentPosition(next)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      )
    }
  })

  test('counts the tasks of a group', async () => {
    stubTasksApi(WORKSPACE, [PROJECT], { tasks: TASKS })

    await renderList()

    const group = (await screen.findByRole('heading', { name: 'To do' })).closest(
      'section',
    )

    expect(group).toHaveTextContent('2')
  })

  test('shows the key, the title, the assignee, the priority, the deadline and the estimate', async () => {
    stubTasksApi(WORKSPACE, [PROJECT], { tasks: [FOOTER_TASK] })

    await renderList()

    await screen.findByText('Draw the footer')

    const row = rowOf('Draw the footer')

    expect(row.getByText('WEB-1')).toBeVisible()
    expect(row.getByRole('img', { name: 'Linus' })).toBeVisible()
    expect(row.getByText('Високий')).toBeVisible()
    expect(row.getByText(/31/)).toBeVisible()
    expect(row.getByText('1г 30хв')).toBeVisible()
  })

  test('shows no priority, assignee, deadline or estimate that a task has not', async () => {
    stubTasksApi(WORKSPACE, [PROJECT], { tasks: [CONTACT_TASK] })

    await renderList()

    await screen.findByText('Write the contact page')

    const row = rowOf('Write the contact page')

    expect(row.queryByRole('img')).toBeNull()
    expect(row.queryByText('Без пріоритету')).toBeNull()
    expect(row.queryByText(/хв/)).toBeNull()
    expect(row.getByText('WEB-2')).toBeVisible()
  })

  test('shows placeholder rows while the tasks load', async () => {
    const { fetchMock } = stubTasksApi(WORKSPACE, [PROJECT], { tasks: TASKS })

    const release = holdRequests(fetchMock, TASKS_PATH)

    await renderList()

    expect(
      await screen.findByRole('status', { name: 'Завантаження задач' }),
    ).toBeVisible()

    release()

    expect(await screen.findByText('Draw the footer')).toBeVisible()
    expect(screen.queryByRole('status', { name: 'Завантаження задач' })).toBeNull()
  })

  test('shows an error with a retry when the tasks fail to load', async () => {
    const { failTasks } = stubTasksApi(WORKSPACE, [PROJECT], { tasks: TASKS })

    failTasks(true)

    await renderList()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося завантажити задачі',
    )

    failTasks(false)
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByText('Draw the footer')).toBeVisible()
  })

  test('shows the error when the statuses fail to load', async () => {
    const { failStatuses } = stubTasksApi(WORKSPACE, [PROJECT], { tasks: TASKS })

    failStatuses(true)

    await renderList()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося завантажити задачі',
    )
  })

  test('shows the empty state for a project without tasks', async () => {
    stubTasksApi(WORKSPACE, [PROJECT])

    await renderList()

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: "Задачі з'являться тут",
      }),
    ).toBeVisible()
  })

  test.each(['member', 'guest'] as const)('shows the list to a %s', async (role) => {
    stubTasksApi({ ...WORKSPACE, role }, [PROJECT], { tasks: TASKS })

    await renderList()

    expect(await screen.findByText('Draw the footer')).toBeVisible()
  })

  test('shows the list of an archived project', async () => {
    stubTasksApi(WORKSPACE, [ARCHIVED_PROJECT], {
      tasks: [{ ...FOOTER_TASK, key: 'OLD-1' }],
    })

    await renderList('/workspaces/ada-lab/projects/OLD')

    expect(await screen.findByText('Draw the footer')).toBeVisible()
  })
})
