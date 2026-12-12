import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { MyTask } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { holdRequests } from '@shared/testing/hold-requests'
import { PROJECT, SECOND_PROJECT } from '@features/projects/testing'
import { TASKS } from '@features/tasks/testing'
import { formatCalendarDate } from '@shared/utils/format-calendar-date'
import { WORKSPACE } from '@features/workspaces/testing'
import { MY_TASKS, stubMyTasksApi } from '../../testing'

const MY_TASKS_URL = '/workspaces/ada-lab/my-tasks'

const MY_TASKS_PATH = '/api/v1/workspaces/ada-lab/my-tasks'

const GROUP_NAMES = ['В роботі', 'Не розпочаті', 'Беклог', 'Нещодавно завершені']

async function renderPage(myTasks: readonly MyTask[] = MY_TASKS) {
  const api = stubMyTasksApi(WORKSPACE, [PROJECT, SECOND_PROJECT], {
    myTasks,
    tasks: TASKS,
  })

  const rendered = await renderRoute(MY_TASKS_URL)

  return { ...api, ...rendered }
}

async function findGroup(name: string) {
  return within(await screen.findByRole('region', { name }))
}

function rowOf(group: ReturnType<typeof within>, title: string) {
  const row = group.getByRole('link', { name: title }).closest('li')

  if (!row) throw new Error(`No row for ${title}`)

  return within(row)
}

describe('MyTasksScreen', () => {
  test('shows the groups in the order of the categories', async () => {
    await renderPage()

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      'Мої задачі',
    )

    const headings = await screen.findAllByRole('heading', { level: 2 })

    expect(headings.map(({ textContent }) => textContent)).toEqual(GROUP_NAMES)
  })

  test('puts every task in the group of its status and counts them', async () => {
    await renderPage()

    const unstarted = await findGroup('Не розпочаті')

    expect(unstarted.getAllByRole('listitem')).toHaveLength(2)
    expect(unstarted.getByRole('link', { name: 'Draw the footer' })).toBeVisible()
    expect(unstarted.getByRole('link', { name: 'Ship the build' })).toBeVisible()
    expect(unstarted.getByText('2')).toBeVisible()

    const started = await findGroup('В роботі')

    expect(started.getByRole('link', { name: 'Fix the menu' })).toBeVisible()
  })

  test('keeps the order of the answer inside a group', async () => {
    await renderPage()

    const unstarted = await findGroup('Не розпочаті')

    const titles = unstarted
      .getAllByRole('link')
      .map(({ textContent }) => textContent)

    expect(titles).toEqual(['Ship the build', 'Draw the footer'])
  })

  test('shows the key, the project, the status, the deadline, the priority and the estimate', async () => {
    await renderPage()

    const unstarted = await findGroup('Не розпочаті')

    const row = rowOf(unstarted, 'Draw the footer')

    expect(row.getByText('WEB-1')).toBeVisible()
    expect(row.getByText('Website')).toBeVisible()
    expect(row.getByText('To do')).toBeVisible()
    expect(row.getByText(formatCalendarDate('2026-12-31', 'uk'))).toBeVisible()
    expect(row.getByText('Високий')).toBeVisible()
    expect(row.getByText('1г 30хв')).toBeVisible()
  })

  test('marks the deadline of an open task that is past', async () => {
    await renderPage()

    const unstarted = await findGroup('Не розпочаті')

    expect(unstarted.getByText('прострочено')).toBeInTheDocument()
    expect(unstarted.getAllByText('прострочено')).toHaveLength(1)
  })

  test('leaves out what a task does not have', async () => {
    await renderPage()

    const backlog = await findGroup('Беклог')

    expect(backlog.queryByText('Без пріоритету')).toBeNull()
    expect(backlog.queryByText('1г 30хв')).toBeNull()
  })

  test('opens the task at its own address in its project', async () => {
    const { router } = await renderPage()

    const started = await findGroup('В роботі')

    fireEvent.click(started.getByRole('link', { name: 'Fix the menu' }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        '/workspaces/ada-lab/projects/WEB/tasks/3',
      )
    })

    expect(await screen.findByRole('dialog', { name: 'WEB-3' })).toBeVisible()
  })

  test('shows the empty state with a link to the projects when there are no tasks', async () => {
    await renderPage([])

    expect(await screen.findByText('У вас немає задач')).toBeVisible()
    expect(screen.getByRole('link', { name: 'До проєктів' })).toHaveAttribute(
      'href',
      '/workspaces/ada-lab/projects',
    )
    expect(screen.queryAllByRole('region')).toHaveLength(0)
  })

  test('shows a skeleton while the tasks load', async () => {
    const api = stubMyTasksApi(WORKSPACE, [PROJECT], { myTasks: MY_TASKS })

    const release = holdRequests(api.fetchMock, MY_TASKS_PATH)

    await renderRoute(MY_TASKS_URL)

    expect(
      await screen.findByRole('status', { name: 'Завантаження задач' }),
    ).toBeVisible()
    expect(screen.queryAllByRole('region')).toHaveLength(0)

    release()

    expect(await screen.findByRole('region', { name: 'В роботі' })).toBeVisible()
  })

  test('shows an error with a retry when the tasks fail to load', async () => {
    const api = stubMyTasksApi(WORKSPACE, [PROJECT], { myTasks: MY_TASKS })

    api.failMyTasks(true)

    await renderRoute(MY_TASKS_URL)

    expect(await screen.findByText('Не вдалося завантажити задачі')).toBeVisible()

    api.failMyTasks(false)

    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByRole('region', { name: 'В роботі' })).toBeVisible()
  })
})
