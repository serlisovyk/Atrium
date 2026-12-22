import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {
  SOCKET_EVENT,
  type Sprint,
  type Task,
  type VelocitySprint,
  type WorkspaceRole,
} from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fakeSocket } from '@shared/testing/fake-socket'
import { fillField } from '@shared/testing/fill-field'
import { holdRequests } from '@shared/testing/hold-requests'
import { pickDate } from '@shared/testing/pick-date'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { useToastStore } from '@shared/toast'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import {
  ACTIVE_SPRINT,
  COMPLETED_SPRINT,
  FIRST_SPRINT,
  SECOND_SPRINT,
  stubSprintsApi,
  VELOCITY_SPRINTS,
} from '@features/sprints/testing'
import {
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  IDEA_TASK,
  MENU_TASK,
  SUBTASK,
} from '@features/tasks/testing'
import { getLocalDate } from '@shared/utils/get-local-date'
import { WORKSPACE } from '@features/workspaces/testing'

const BACKLOG_URL = '/workspaces/ada-lab/projects/WEB?view=backlog'

const TASKS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks'

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

const SPRINT_PROJECT = { ...PROJECT, sprintsEnabled: true }

const IN_FIRST: Task = { ...FOOTER_TASK, points: 3, sprintId: FIRST_SPRINT.id }

const IN_BACKLOG: Task = { ...CONTACT_TASK, points: 5 }

const IN_ACTIVE: Task = { ...MENU_TASK, points: 8, sprintId: ACTIVE_SPRINT.id }

const DONE_OUTSIDE: Task = {
  ...CONTACT_TASK,
  id: 'b0000000-0000-4000-8000-000000000007',
  number: 7,
  key: 'WEB-7',
  title: 'Ship the old page',
  statusId: DONE_STATUS.id,
  points: 13,
}

const TASKS: readonly Task[] = [
  IN_FIRST,
  IN_BACKLOG,
  IN_ACTIVE,
  IDEA_TASK,
  DONE_OUTSIDE,
  { ...SUBTASK, sprintId: FIRST_SPRINT.id },
]

const SPRINTS: readonly Sprint[] = [
  FIRST_SPRINT,
  SECOND_SPRINT,
  ACTIVE_SPRINT,
  COMPLETED_SPRINT,
]

interface RenderBacklogOptions {
  role?: WorkspaceRole
  url?: string
  tasks?: readonly Task[]
  sprints?: readonly Sprint[]
  velocity?: readonly VelocitySprint[]
  isChartFailing?: boolean
}

async function renderBacklog(options: RenderBacklogOptions = {}) {
  const {
    role = 'member',
    url = BACKLOG_URL,
    tasks = TASKS,
    sprints = SPRINTS,
    velocity = VELOCITY_SPRINTS,
    isChartFailing = false,
  } = options

  const api = stubSprintsApi(
    { ...WORKSPACE, role },
    [SPRINT_PROJECT, { ...ARCHIVED_PROJECT, sprintsEnabled: true }],
    { tasks, sprints, velocity },
  )

  api.failCharts(isChartFailing)

  const result = await renderRoute(url)

  await screen.findByRole('heading', { level: 2, name: 'Беклог' })

  return { ...api, ...result }
}

function daysFromToday(days: number) {
  const day = new Date()

  day.setDate(day.getDate() + days)

  return getLocalDate(day)
}

function blockOf(name: string) {
  const section = screen.getByRole('heading', { level: 2, name }).closest('section')

  if (!section) throw new Error(`No block ${name}`)

  return within(section)
}

async function patchesOf(
  fetchMock: Awaited<ReturnType<typeof renderBacklog>>['fetchMock'],
) {
  const bodies: unknown[] = []

  for (const [request] of fetchMock.mock.calls) {
    if (request.method === 'PATCH') bodies.push(await request.clone().json())
  }

  return bodies
}

function menuOf(key: string) {
  return within(
    screen.getByRole('menu', { name: `Перенести ${key} в…`, hidden: true }),
  )
}

function moveTo(key: string, destination: string) {
  fireEvent.click(screen.getByRole('button', { name: `Перенести ${key} в…` }))
  fireEvent.click(
    menuOf(key).getByRole('menuitemradio', { name: destination, hidden: true }),
  )
}

describe('Backlog', () => {
  beforeEach(() => stubMatchMedia(true))

  afterEach(() => useToastStore.getState().close())

  test('has a block per active and planned sprint by number, then the backlog', async () => {
    await renderBacklog()

    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map(({ textContent }) => textContent),
    ).toEqual(['Sprint 1', 'Sprint 2', 'Sprint 3', 'Беклог', 'Velocity'])
  })

  test('names the active sprint and shows its dates and its goal', async () => {
    await renderBacklog()

    const block = blockOf('Sprint 3')

    expect(block.getByText('Активний')).toBeVisible()
    expect(block.getByText('Ship the footer')).toBeVisible()
    expect(block.getByText(/1 груд\. 2026/)).toBeVisible()
    expect(blockOf('Sprint 1').queryByText('Активний')).toBeNull()
  })

  test('lists the tasks of a block with their points and the sum of the block', async () => {
    await renderBacklog()

    const block = blockOf('Sprint 1')

    expect(block.getByRole('link', { name: 'Draw the footer' })).toBeVisible()
    expect(block.getByText('Поінтів: 3')).toBeVisible()
    expect(block.getByText('Задач: 1')).toBeVisible()
    expect(blockOf('Sprint 3').getByText('Поінтів: 8')).toBeVisible()
  })

  test('lists only the open tasks outside the sprints in the backlog', async () => {
    await renderBacklog()

    const block = blockOf('Беклог')

    expect(block.getByRole('link', { name: 'Write the contact page' })).toBeVisible()
    expect(block.getByRole('link', { name: 'An old idea' })).toBeVisible()
    expect(block.queryByRole('link', { name: 'Ship the old page' })).toBeNull()
    expect(block.getByText('Поінтів: 5')).toBeVisible()
    expect(block.getByText('Задач: 2')).toBeVisible()
  })

  test('lists no subtask of its own', async () => {
    await renderBacklog()

    expect(screen.queryByRole('link', { name: 'Sketch the links' })).toBeNull()
    expect(blockOf('Sprint 1').getByText('Задач: 1')).toBeVisible()
  })

  test('says an empty sprint and an empty backlog have no tasks', async () => {
    await renderBacklog({ tasks: [] })

    expect(blockOf('Sprint 2').getByText('У спринті поки немає задач')).toBeVisible()
    expect(blockOf('Беклог').getByText('Беклог порожній')).toBeVisible()
    expect(blockOf('Беклог').getByText('Поінтів: 0')).toBeVisible()
  })

  test('opens the task dialog over the backlog and returns to it', async () => {
    const { router } = await renderBacklog()

    fireEvent.click(screen.getByRole('link', { name: 'Draw the footer' }))

    expect(await screen.findByRole('dialog', { name: 'WEB-1' })).toBeVisible()
    expect(router.state.location.search).toEqual({ view: 'backlog' })

    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByRole('heading', { level: 2, name: 'Беклог' })).toBeVisible()
  })

  describe('moving a task', () => {
    test('offers the backlog and every open sprint, the place of the task checked', async () => {
      await renderBacklog()

      fireEvent.click(screen.getByRole('button', { name: 'Перенести WEB-1 в…' }))

      const menu = menuOf('WEB-1')

      expect(
        menu
          .getAllByRole('menuitemradio', { hidden: true })
          .map(({ textContent }) => textContent),
      ).toEqual(['Беклог', 'Sprint 1', 'Sprint 2', 'Sprint 3'])
      expect(
        menu.getByRole('menuitemradio', { name: 'Sprint 1', hidden: true }),
      ).toBeChecked()
      expect(
        menu.getByRole('menuitemradio', { name: 'Беклог', hidden: true }),
      ).not.toBeChecked()
    })

    test('changes the sums of both blocks at once and sends the sprint', async () => {
      const { fetchMock } = await renderBacklog()

      moveTo('WEB-2', 'Sprint 1')

      await waitFor(() =>
        expect(blockOf('Sprint 1').getByText('Поінтів: 8')).toBeVisible(),
      )
      expect(blockOf('Sprint 1').getByText('Задач: 2')).toBeVisible()
      expect(
        blockOf('Sprint 1').getByRole('link', { name: 'Write the contact page' }),
      ).toBeVisible()
      expect(blockOf('Беклог').getByText('Поінтів: 0')).toBeVisible()
      expect(
        blockOf('Беклог').queryByRole('link', { name: 'Write the contact page' }),
      ).toBeNull()
      expect(await patchesOf(fetchMock)).toEqual([{ sprintId: FIRST_SPRINT.id }])
    })

    test('sends null when a task goes back to the backlog', async () => {
      const { fetchMock } = await renderBacklog()

      moveTo('WEB-1', 'Беклог')

      await waitFor(() =>
        expect(blockOf('Беклог').getByText('Поінтів: 8')).toBeVisible(),
      )
      expect(await patchesOf(fetchMock)).toEqual([{ sprintId: null }])
      expect(blockOf('Sprint 1').getByText('Поінтів: 0')).toBeVisible()
    })

    test('works from the keyboard alone', async () => {
      const { fetchMock } = await renderBacklog()

      const trigger = screen.getByRole('button', { name: 'Перенести WEB-2 в…' })

      trigger.focus()
      fireEvent.click(trigger)

      const menu = screen.getByRole('menu', {
        name: 'Перенести WEB-2 в…',
        hidden: true,
      })

      expect(
        menuOf('WEB-2').getByRole('menuitemradio', { name: 'Беклог', hidden: true }),
      ).toHaveFocus()

      fireEvent.keyDown(menu, { key: 'ArrowDown' })

      const sprint = menuOf('WEB-2').getByRole('menuitemradio', {
        name: 'Sprint 1',
        hidden: true,
      })

      expect(sprint).toHaveFocus()

      fireEvent.click(sprint)

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([{ sprintId: FIRST_SPRINT.id }]),
      )

      await waitFor(() =>
        expect(
          blockOf('Sprint 1').getByRole('button', { name: 'Перенести WEB-2 в…' }),
        ).toHaveFocus(),
      )
    })

    test('says so and leaves the row where it was when the move fails', async () => {
      const { failUpdate } = await renderBacklog()

      failUpdate(true)

      moveTo('WEB-2', 'Sprint 1')

      expect(await screen.findByRole('status')).toHaveTextContent(
        'Не вдалося перенести задачу',
      )
      expect(
        blockOf('Беклог').getByRole('link', { name: 'Write the contact page' }),
      ).toBeVisible()
      expect(blockOf('Sprint 1').getByText('Поінтів: 3')).toBeVisible()
    })

    test('offers a guest no menu', async () => {
      await renderBacklog({ role: 'guest' })

      expect(screen.getByRole('link', { name: 'Draw the footer' })).toBeVisible()
      expect(screen.queryByRole('button', { name: /Перенести/ })).toBeNull()
    })

    test('offers nothing in an archived project', async () => {
      await renderBacklog({
        role: 'owner',
        url: '/workspaces/ada-lab/projects/OLD?view=backlog',
        tasks: TASKS.map((task) => ({
          ...task,
          key: task.key.replace('WEB', 'OLD'),
        })),
      })

      expect(screen.queryByRole('button', { name: /Перенести/ })).toBeNull()
    })
  })

  describe('sprints', () => {
    async function bodiesOf(
      fetchMock: Awaited<ReturnType<typeof renderBacklog>>['fetchMock'],
      method: string,
    ) {
      const bodies: unknown[] = []

      for (const [request] of fetchMock.mock.calls) {
        if (request.method === method) bodies.push(await request.clone().json())
      }

      return bodies
    }

    test('lets an editor create a sprint with a name, a goal and dates', async () => {
      const { fetchMock } = await renderBacklog()

      fireEvent.click(screen.getByRole('button', { name: 'Створити спринт' }))

      const dialog = await screen.findByRole('dialog', { name: 'Новий спринт' })

      fillField('Назва', ' Sprint 10 ')
      fillField('Мета', 'Launch')
      pickDate('Початок', 'Завтра')
      pickDate('Кінець', 'Через тиждень')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Створити' }))

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Sprint 10' }),
      ).toBeVisible()
      expect(await bodiesOf(fetchMock, 'POST')).toEqual([
        {
          name: 'Sprint 10',
          goal: 'Launch',
          startDate: daysFromToday(1),
          endDate: daysFromToday(7),
        },
      ])
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    })

    test('leaves the name to the server when it is empty', async () => {
      const { fetchMock } = await renderBacklog()

      fireEvent.click(screen.getByRole('button', { name: 'Створити спринт' }))

      const dialog = await screen.findByRole('dialog', { name: 'Новий спринт' })

      fireEvent.click(within(dialog).getByRole('button', { name: 'Створити' }))

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Sprint 5' }),
      ).toBeVisible()
      expect(await bodiesOf(fetchMock, 'POST')).toEqual([
        { goal: '', startDate: null, endDate: null },
      ])
    })

    test('refuses an end before the start and sends nothing', async () => {
      const { fetchMock } = await renderBacklog()

      fireEvent.click(screen.getByRole('button', { name: 'Створити спринт' }))

      const dialog = await screen.findByRole('dialog', { name: 'Новий спринт' })

      pickDate('Початок', 'Через тиждень')
      pickDate('Кінець', 'Завтра')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Створити' }))

      expect(await within(dialog).findByText(/Некоректне значення/)).toBeVisible()
      expect(await bodiesOf(fetchMock, 'POST')).toEqual([])
    })

    test('changes a planned sprint and shows the new name and goal', async () => {
      const { fetchMock } = await renderBacklog()

      fireEvent.click(
        screen.getByRole('button', { name: 'Змінити спринт Sprint 1' }),
      )

      const dialog = await screen.findByRole('dialog', { name: 'Змінити спринт' })

      expect(within(dialog).getByLabelText('Назва')).toHaveValue('Sprint 1')

      fillField('Назва', 'Alpha')
      fillField('Мета', 'Be first')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Зберегти' }))

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Alpha' }),
      ).toBeVisible()
      expect(screen.getByText('Be first')).toBeVisible()
      expect(await bodiesOf(fetchMock, 'PATCH')).toEqual([
        {
          name: 'Alpha',
          goal: 'Be first',
          startDate: FIRST_SPRINT.startDate,
          endDate: FIRST_SPRINT.endDate,
        },
      ])
    })

    test('deletes a planned sprint after a confirmation and returns its tasks to the backlog', async () => {
      await renderBacklog()

      fireEvent.click(
        screen.getByRole('button', { name: 'Видалити спринт Sprint 1' }),
      )

      const dialog = await screen.findByRole('dialog', { name: 'Видалити спринт?' })

      fireEvent.click(within(dialog).getByRole('button', { name: 'Видалити' }))

      await waitFor(() =>
        expect(
          screen.queryByRole('heading', { level: 2, name: 'Sprint 1' }),
        ).toBeNull(),
      )
      expect(
        blockOf('Беклог').getByRole('link', { name: 'Draw the footer' }),
      ).toBeVisible()
    })

    test('keeps the sprint when the confirmation is cancelled', async () => {
      await renderBacklog()

      fireEvent.click(
        screen.getByRole('button', { name: 'Видалити спринт Sprint 1' }),
      )

      const dialog = await screen.findByRole('dialog', { name: 'Видалити спринт?' })

      fireEvent.click(within(dialog).getByRole('button', { name: 'Скасувати' }))

      expect(
        screen.getByRole('heading', { level: 2, name: 'Sprint 1' }),
      ).toBeVisible()
    })

    test('offers no change or delete for an active sprint', async () => {
      await renderBacklog()

      expect(
        screen.queryByRole('button', { name: 'Змінити спринт Sprint 3' }),
      ).toBeNull()
      expect(
        screen.queryByRole('button', { name: 'Видалити спринт Sprint 3' }),
      ).toBeNull()
      expect(
        screen.getByRole('button', { name: 'Змінити спринт Sprint 2' }),
      ).toBeVisible()
    })

    test('offers a guest no start or complete', async () => {
      await renderBacklog({ role: 'guest', sprints: [FIRST_SPRINT, ACTIVE_SPRINT] })

      expect(screen.queryByRole('button', { name: /Почати спринт/ })).toBeNull()
      expect(screen.queryByRole('button', { name: /Завершити спринт/ })).toBeNull()
    })

    test('offers a guest none of the sprint controls', async () => {
      await renderBacklog({ role: 'guest' })

      expect(screen.queryByRole('button', { name: 'Створити спринт' })).toBeNull()
      expect(screen.queryByRole('button', { name: /Змінити спринт/ })).toBeNull()
      expect(screen.queryByRole('button', { name: /Видалити спринт/ })).toBeNull()
    })

    test('offers none of them in an archived project', async () => {
      await renderBacklog({
        role: 'owner',
        url: '/workspaces/ada-lab/projects/OLD?view=backlog',
      })

      expect(screen.queryByRole('button', { name: 'Створити спринт' })).toBeNull()
      expect(screen.queryByRole('button', { name: /Змінити спринт/ })).toBeNull()
    })
  })

  describe('starting a sprint', () => {
    const PLANNED_ONLY: readonly Sprint[] = [FIRST_SPRINT, SECOND_SPRINT]

    const SCHEDULED: Sprint = {
      ...FIRST_SPRINT,
      goal: 'Be ready',
      startDate: '2026-12-14',
      endDate: '2026-12-28',
    }

    async function requestsOf(
      fetchMock: Awaited<ReturnType<typeof renderBacklog>>['fetchMock'],
      method: string,
      suffix = '',
    ) {
      const bodies: unknown[] = []

      for (const [request] of fetchMock.mock.calls) {
        const { pathname } = new URL(request.url)

        if (request.method === method && pathname.endsWith(suffix)) {
          bodies.push(
            request.method === 'PATCH' ? await request.clone().json() : null,
          )
        }
      }

      return bodies
    }

    test('disables the start of a planned sprint while another sprint is active and says why', async () => {
      await renderBacklog()

      const block = blockOf('Sprint 1')

      const start = block.getByRole('button', { name: 'Почати спринт Sprint 1' })

      expect(start).toHaveAttribute('aria-disabled', 'true')
      expect(start).toHaveAccessibleDescription('Спершу завершіть активний спринт')
      expect(
        blockOf('Sprint 3').queryByRole('button', { name: /Почати спринт/ }),
      ).toBeNull()
    })

    test('puts the reason under the header of the block, outside the buttons', async () => {
      await renderBacklog()

      const hint = blockOf('Sprint 1').getByText('Спершу завершіть активний спринт')
      const header = screen.getByRole('heading', { level: 2, name: 'Sprint 1' })

      expect(hint.tagName).toBe('P')
      expect(header.parentElement).not.toContainElement(hint)
    })

    test('keeps the blocked start focusable and opens nothing on it', async () => {
      await renderBacklog()

      const start = blockOf('Sprint 1').getByRole('button', {
        name: 'Почати спринт Sprint 1',
      })

      start.focus()
      fireEvent.click(start)

      expect(start).toHaveFocus()
      expect(screen.queryByRole('dialog', { name: 'Почати спринт' })).toBeNull()
    })

    test('lets an editor start a planned sprint when none is active', async () => {
      await renderBacklog({ sprints: PLANNED_ONLY })

      expect(
        screen.getByRole('button', { name: 'Почати спринт Sprint 1' }),
      ).not.toHaveAttribute('aria-disabled', 'true')
      expect(screen.queryByText('Спершу завершіть активний спринт')).toBeNull()
    })

    test('saves the goal and the dates, starts the sprint and marks it active', async () => {
      const { fetchMock } = await renderBacklog({ sprints: PLANNED_ONLY })

      fireEvent.click(screen.getByRole('button', { name: 'Почати спринт Sprint 1' }))

      const dialog = await screen.findByRole('dialog', { name: 'Почати спринт' })

      fillField('Мета', 'Launch')
      pickDate('Кінець', 'Через тиждень')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Почати' }))

      await waitFor(() =>
        expect(blockOf('Sprint 1').getByText('Активний')).toBeVisible(),
      )
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      expect(await requestsOf(fetchMock, 'PATCH')).toEqual([
        {
          goal: 'Launch',
          startDate: getLocalDate(new Date()),
          endDate: daysFromToday(7),
        },
      ])
      expect(await requestsOf(fetchMock, 'POST', '/start')).toHaveLength(1)
      expect(
        screen.getByRole('button', { name: 'Почати спринт Sprint 2' }),
      ).toHaveAttribute('aria-disabled', 'true')
    })

    test('starts a sprint that has its dates and goal without a patch', async () => {
      const { fetchMock } = await renderBacklog({
        sprints: [SCHEDULED, SECOND_SPRINT],
      })

      fireEvent.click(screen.getByRole('button', { name: 'Почати спринт Sprint 1' }))

      const dialog = await screen.findByRole('dialog', { name: 'Почати спринт' })

      expect(within(dialog).getByLabelText('Мета')).toHaveValue('Be ready')
      expect(
        within(dialog).getByRole('combobox', { name: 'Початок' }),
      ).toHaveTextContent('14 груд. 2026 р.')

      fireEvent.click(within(dialog).getByRole('button', { name: 'Почати' }))

      await waitFor(() =>
        expect(blockOf('Sprint 1').getByText('Активний')).toBeVisible(),
      )
      expect(await requestsOf(fetchMock, 'PATCH')).toEqual([])
      expect(await requestsOf(fetchMock, 'POST', '/start')).toHaveLength(1)
    })

    test('refuses an end before the start and sends nothing', async () => {
      const { fetchMock } = await renderBacklog({ sprints: PLANNED_ONLY })

      fireEvent.click(screen.getByRole('button', { name: 'Почати спринт Sprint 1' }))

      const dialog = await screen.findByRole('dialog', { name: 'Почати спринт' })

      pickDate('Початок', 'Через тиждень')
      pickDate('Кінець', 'Завтра')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Почати' }))

      expect(await within(dialog).findByText(/Некоректне значення/)).toBeVisible()
      expect(await requestsOf(fetchMock, 'POST', '/start')).toEqual([])
    })

    test('shows the general error when another member started a sprint meanwhile', async () => {
      const { addSprint } = await renderBacklog({ sprints: PLANNED_ONLY })

      fireEvent.click(screen.getByRole('button', { name: 'Почати спринт Sprint 1' }))

      const dialog = await screen.findByRole('dialog', { name: 'Почати спринт' })

      addSprint(ACTIVE_SPRINT)
      fireEvent.click(within(dialog).getByRole('button', { name: 'Почати' }))

      expect(await within(dialog).findByText(/Щось пішло не так/)).toBeVisible()
      expect(blockOf('Sprint 1').queryByText('Активний')).toBeNull()
    })

    test('offers no start in an archived project', async () => {
      await renderBacklog({
        role: 'owner',
        url: '/workspaces/ada-lab/projects/OLD?view=backlog',
        sprints: PLANNED_ONLY,
      })

      expect(screen.queryByRole('button', { name: /Почати спринт/ })).toBeNull()
    })
  })

  describe('completing a sprint', () => {
    const DONE_IN_ACTIVE: Task = {
      ...CONTACT_TASK,
      id: 'b0000000-0000-4000-8000-000000000008',
      number: 8,
      key: 'WEB-8',
      title: 'Finished work',
      statusId: DONE_STATUS.id,
      points: 2,
      sprintId: ACTIVE_SPRINT.id,
    }

    const OPEN_SUBTASK: Task = { ...SUBTASK, sprintId: ACTIVE_SPRINT.id }

    const ACTIVE_TASKS: readonly Task[] = [IN_ACTIVE, DONE_IN_ACTIVE, OPEN_SUBTASK]

    const COMPLETE = { name: 'Завершити спринт Sprint 3' }

    async function completeRequests(
      fetchMock: Awaited<ReturnType<typeof renderBacklog>>['fetchMock'],
    ) {
      const bodies: unknown[] = []

      for (const [request] of fetchMock.mock.calls) {
        const { pathname } = new URL(request.url)

        if (request.method === 'POST' && pathname.endsWith('/complete')) {
          bodies.push(await request.clone().json())
        }
      }

      return bodies
    }

    async function openDialog() {
      fireEvent.click(screen.getByRole('button', COMPLETE))

      return screen.findByRole('dialog', { name: 'Завершити спринт' })
    }

    test('offers the end only on the active sprint', async () => {
      await renderBacklog({ tasks: ACTIVE_TASKS })

      expect(blockOf('Sprint 3').getByRole('button', COMPLETE)).toBeEnabled()
      expect(
        screen.getAllByRole('button', { name: /Завершити спринт/ }),
      ).toHaveLength(1)
    })

    test('counts the unfinished tasks of the sprint, subtasks included', async () => {
      await renderBacklog({ tasks: ACTIVE_TASKS })

      const dialog = await openDialog()

      expect(within(dialog).getByText('Задач, що не завершені: 2')).toBeVisible()
      expect(within(dialog).getByLabelText('Куди перенести')).toHaveValue('')
    })

    test('offers the backlog and every planned sprint as the place for them', async () => {
      await renderBacklog({ tasks: ACTIVE_TASKS })

      const dialog = await openDialog()

      expect(
        within(dialog)
          .getAllByRole('option')
          .map(({ textContent }) => textContent),
      ).toEqual(['Беклог', 'Sprint 1', 'Sprint 2'])
    })

    test('moves the unfinished tasks to the backlog by default and closes the block', async () => {
      const { fetchMock } = await renderBacklog({ tasks: ACTIVE_TASKS })

      const dialog = await openDialog()

      fireEvent.click(within(dialog).getByRole('button', { name: 'Завершити' }))

      await waitFor(() =>
        expect(
          screen.queryByRole('heading', { level: 2, name: 'Sprint 3' }),
        ).toBeNull(),
      )
      expect(
        blockOf('Беклог').getByRole('link', { name: 'Fix the menu' }),
      ).toBeVisible()
      expect(await completeRequests(fetchMock)).toEqual([{ moveTo: null }])
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    })

    test('moves the unfinished tasks to the chosen planned sprint', async () => {
      const { fetchMock } = await renderBacklog({ tasks: ACTIVE_TASKS })

      const dialog = await openDialog()

      fillField('Куди перенести', SECOND_SPRINT.id)
      fireEvent.click(within(dialog).getByRole('button', { name: 'Завершити' }))

      await waitFor(() =>
        expect(
          blockOf('Sprint 2').getByRole('link', { name: 'Fix the menu' }),
        ).toBeVisible(),
      )
      expect(await completeRequests(fetchMock)).toEqual([
        { moveTo: SECOND_SPRINT.id },
      ])
    })

    test('says everything is done and asks for no place when nothing is left', async () => {
      await renderBacklog({ tasks: [DONE_IN_ACTIVE] })

      const dialog = await openDialog()

      expect(within(dialog).getByText('Усі задачі завершено')).toBeVisible()
      expect(within(dialog).queryByLabelText('Куди перенести')).toBeNull()

      fireEvent.click(within(dialog).getByRole('button', { name: 'Завершити' }))

      await waitFor(() =>
        expect(
          screen.queryByRole('heading', { level: 2, name: 'Sprint 3' }),
        ).toBeNull(),
      )
    })

    test('shows the general error when the sprint was completed meanwhile', async () => {
      const { finishSprint } = await renderBacklog({ tasks: ACTIVE_TASKS })

      const dialog = await openDialog()

      finishSprint(ACTIVE_SPRINT.id)
      fireEvent.click(within(dialog).getByRole('button', { name: 'Завершити' }))

      expect(await within(dialog).findByText(/Щось пішло не так/)).toBeVisible()
      expect(blockOf('Sprint 3').getByText('Активний')).toBeVisible()
    })

    test('keeps the sprint active when the dialog is closed', async () => {
      await renderBacklog({ tasks: ACTIVE_TASKS })

      await openDialog()

      fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))

      expect(blockOf('Sprint 3').getByText('Активний')).toBeVisible()
    })

    test('offers no end in an archived project', async () => {
      await renderBacklog({
        role: 'owner',
        url: '/workspaces/ada-lab/projects/OLD?view=backlog',
      })

      expect(screen.queryByRole('button', { name: /Завершити спринт/ })).toBeNull()
    })
  })

  describe('states', () => {
    test('shows a skeleton while the tasks load', async () => {
      const api = stubSprintsApi(WORKSPACE, [SPRINT_PROJECT], {
        tasks: TASKS,
        sprints: SPRINTS,
      })

      const release = holdRequests(api.fetchMock, TASKS_PATH)

      await renderRoute(BACKLOG_URL)

      expect(
        await screen.findByRole('status', { name: 'Завантаження задач' }),
      ).toBeVisible()

      release()

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Беклог' }),
      ).toBeVisible()
    })

    test('shows an error with a retry when the sprints fail to load', async () => {
      const api = stubSprintsApi(WORKSPACE, [SPRINT_PROJECT], { tasks: TASKS })

      api.failSprints(true)

      await renderRoute(BACKLOG_URL)

      const alert = await screen.findByRole('alert')

      expect(alert).toHaveTextContent('Не вдалося завантажити спринти')

      api.failSprints(false)
      fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Sprint 1' }),
      ).toBeVisible()
    })
  })

  describe('in real time', () => {
    test('shows a sprint another tab created', async () => {
      const { addSprint } = await renderBacklog()

      const created: Sprint = {
        ...SECOND_SPRINT,
        id: crypto.randomUUID(),
        number: 9,
        name: 'Sprint 9',
      }

      act(() => fakeSocket.serverConnects())
      addSprint(created)
      act(() => {
        fakeSocket.serverEmits(SOCKET_EVENT.SPRINT_CREATED, {
          originId: OTHER_TAB_ID,
          projectId: SPRINT_PROJECT.id,
          sprint: created,
        })
      })

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Sprint 9' }),
      ).toBeVisible()
    })
  })
  describe('velocity', () => {
    function velocityBlock() {
      const section = screen
        .getByRole('heading', { level: 2, name: 'Velocity' })
        .closest('section')

      if (!section) throw new Error('No velocity block')

      return within(section)
    }

    test('comes after the sprint blocks and the backlog', async () => {
      await renderBacklog()

      const headings = screen.getAllByRole('heading', { level: 2 })

      expect(headings.at(-1)).toHaveTextContent('Velocity')
    })

    test('shows the points at the start and completed of every completed sprint', async () => {
      await renderBacklog()

      const table = await velocityBlock().findByRole('table', {
        name: 'Velocity за спринтами',
      })

      expect(
        within(table)
          .getAllByRole('columnheader')
          .map(({ textContent }) => textContent),
      ).toEqual(['Спринт', 'На старті', 'Завершено'])

      const rows = within(table).getAllByRole('row')

      expect(rows[1]).toHaveTextContent('Sprint 186')
      expect(rows[2]).toHaveTextContent('Sprint 2109')
      expect(rows[3]).toHaveTextContent('Sprint 433')
    })

    test('shows the average of the last three sprints', async () => {
      await renderBacklog({
        velocity: [
          ...VELOCITY_SPRINTS,
          {
            id: 'd0000000-0000-4000-8000-000000000013',
            number: 5,
            name: 'Sprint 5',
            startPoints: 12,
            completedPoints: 12,
          },
        ],
      })

      const table = await velocityBlock().findByRole('table', {
        name: 'Velocity за спринтами',
      })

      expect(
        within(table).getByRole('row', { name: /Середнє за останні 3/ }),
      ).toHaveTextContent('8')
    })

    test('says there is no completed sprint yet', async () => {
      await renderBacklog({ velocity: [] })

      expect(
        await velocityBlock().findByText('Завершених спринтів ще немає'),
      ).toBeVisible()
      expect(velocityBlock().queryByRole('table')).toBeNull()
    })

    test('shows an error with a retry', async () => {
      await renderBacklog({ isChartFailing: true })

      expect(
        await velocityBlock().findByText('Не вдалося завантажити velocity'),
      ).toBeVisible()
    })

    test('is shown to a guest too', async () => {
      await renderBacklog({ role: 'guest' })

      expect(
        await velocityBlock().findByRole('table', { name: 'Velocity за спринтами' }),
      ).toBeInTheDocument()
    })

    test('lists a closed burndown per completed sprint and opens one', async () => {
      await renderBacklog()

      const buttons = await velocityBlock().findAllByRole('button', {
        name: /^Burndown: /,
      })

      expect(buttons.map(({ textContent }) => textContent)).toEqual([
        'Burndown: Sprint 1',
        'Burndown: Sprint 2',
        'Burndown: Sprint 4',
      ])

      const button = velocityBlock().getByRole('button', {
        name: 'Burndown: Sprint 4',
      })

      expect(button).toHaveAttribute('aria-expanded', 'false')
      expect(
        screen.queryByRole('table', { name: 'Burndown спринту Sprint 4' }),
      ).toBeNull()

      fireEvent.click(button)

      expect(
        await screen.findByRole('table', { name: 'Burndown спринту Sprint 4' }),
      ).toBeInTheDocument()
      expect(button).toHaveAttribute('aria-expanded', 'true')
    })

    test('does not remember the open burndown of a completed sprint', async () => {
      await renderBacklog()

      fireEvent.click(
        await velocityBlock().findByRole('button', { name: 'Burndown: Sprint 1' }),
      )

      await screen.findByRole('table', { name: 'Burndown спринту Sprint 1' })

      expect(
        Object.keys(localStorage).filter((key) => key.startsWith('atrium.burndown')),
      ).toEqual([])
    })

    test('refreshes after a sprint event', async () => {
      const { fetchMock } = await renderBacklog()

      await velocityBlock().findByRole('table', { name: 'Velocity за спринтами' })

      act(() => fakeSocket.serverConnects())
      act(() => {
        fakeSocket.serverEmits(SOCKET_EVENT.SPRINT_UPDATED, {
          originId: OTHER_TAB_ID,
          projectId: SPRINT_PROJECT.id,
          sprint: ACTIVE_SPRINT,
        })
      })

      await waitFor(() =>
        expect(
          fetchMock.mock.calls.filter(([request]) =>
            request.url.endsWith('/sprints/velocity'),
          ),
        ).toHaveLength(2),
      )
    })
  })
})
