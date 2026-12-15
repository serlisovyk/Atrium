import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  SOCKET_EVENT,
  type Sprint,
  type Task,
  type WorkspaceRole,
} from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fakeSocket } from '@shared/testing/fake-socket'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import {
  ACTIVE_SPRINT,
  FIRST_SPRINT,
  SECOND_SPRINT,
  stubSprintsApi,
} from '@features/sprints/testing'
import {
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  IDEA_TASK,
  MENU_TASK,
  stubTasksApi,
} from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const SPRINTS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/sprints'

const BOARD_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/board'

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

const SPRINT_PROJECT = { ...PROJECT, sprintsEnabled: true }

const IN_SPRINT: Task = { ...MENU_TASK, points: 3, sprintId: ACTIVE_SPRINT.id }

const DONE_IN_SPRINT: Task = {
  ...FOOTER_TASK,
  id: 'b0000000-0000-4000-8000-000000000009',
  number: 9,
  key: 'WEB-9',
  title: 'Finished in the sprint',
  statusId: DONE_STATUS.id,
  points: 2,
  sprintId: ACTIVE_SPRINT.id,
}

const OUTSIDE: Task = { ...CONTACT_TASK, sprintId: null }

const TASKS: readonly Task[] = [IN_SPRINT, DONE_IN_SPRINT, OUTSIDE]

const SPRINTS: readonly Sprint[] = [FIRST_SPRINT, SECOND_SPRINT, ACTIVE_SPRINT]

const BOARD_REGION = { name: 'Дошка задач' }

const SWITCH = { name: 'Область дошки' }

const COMPLETE = { name: 'Завершити спринт Sprint 3' }

interface RenderSprintBoardOptions {
  role?: WorkspaceRole
  url?: string
  sprints?: readonly Sprint[]
}

async function renderSprintBoard(options: RenderSprintBoardOptions = {}) {
  const { role = 'member', url = PROJECT_URL, sprints = SPRINTS } = options

  const api = stubSprintsApi(
    { ...WORKSPACE, role },
    [SPRINT_PROJECT, { ...ARCHIVED_PROJECT, sprintsEnabled: true }],
    { tasks: TASKS, sprints },
  )

  const result = await renderRoute(url)

  await screen.findByRole('region', BOARD_REGION)

  return { ...api, ...result }
}

function boardRequests(
  fetchMock: Awaited<ReturnType<typeof renderSprintBoard>>['fetchMock'],
) {
  return fetchMock.mock.calls
    .map(([request]) => new URL(request.url))
    .filter(({ pathname }) => pathname === BOARD_PATH)
}

function cardTitles() {
  return within(screen.getByRole('region', BOARD_REGION))
    .getAllByRole('link')
    .map((link) => link.textContent)
}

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

  test('marks the project screen to fill the window height on the board view', async () => {
    const { rendered } = renderBoard([FOOTER_TASK])

    await rendered

    const board = await screen.findByRole('region', BOARD_REGION)

    expect(board.closest('[data-fill]')).toHaveAttribute('data-fill', 'true')
  })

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

  test('links an empty board to the help about the board', async () => {
    await renderBoard().rendered

    expect(
      await screen.findByRole('link', { name: 'Що таке дошка?' }),
    ).toHaveAttribute('href', '/help/board')
  })

  test('has no help link once the board holds a task', async () => {
    await renderBoard([FOOTER_TASK]).rendered

    await screen.findByRole('heading', { level: 2, name: 'Done' })

    expect(screen.queryByRole('link', { name: 'Що таке дошка?' })).toBeNull()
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

  describe('sprint scope', () => {
    test('shows the active sprint with its goal and the points done', async () => {
      await renderSprintBoard()

      expect(await screen.findByText('Sprint 3')).toBeVisible()
      expect(screen.getByText(/Ship the footer/)).toBeVisible()
      expect(screen.getByText('2 / 5 поінтів')).toBeVisible()
      expect(cardTitles()).toEqual(['Fix the menu', 'Finished in the sprint'])
    })

    test('names the sprint bar after the sprint, or after the whole project', async () => {
      const { router } = await renderSprintBoard()

      const bar = await screen.findByRole('region', { name: 'Sprint 3' })

      expect(within(bar).getByRole('radiogroup', SWITCH)).toBeVisible()

      fireEvent.click(screen.getByRole('radio', { name: 'Весь проєкт' }))

      const wholeBar = await screen.findByRole('region', { name: 'Весь проєкт' })

      expect(within(wholeBar).getByRole('radiogroup', SWITCH)).toBeVisible()
      expect(screen.queryByRole('region', { name: 'Sprint 3' })).toBeNull()
      expect(router.state.location.search).toEqual({ sprint: 'all' })
    })

    test('asks the board for the active sprint with no param', async () => {
      const { fetchMock } = await renderSprintBoard()

      await screen.findByRole('radiogroup', SWITCH)

      expect(boardRequests(fetchMock).map(({ search }) => search)).toEqual([''])
    })

    test('checks the sprint by default, the whole project by the address', async () => {
      await renderSprintBoard()

      expect(await screen.findByRole('radio', { name: 'Спринт 3' })).toBeChecked()
      expect(screen.getByRole('radio', { name: 'Весь проєкт' })).not.toBeChecked()
    })

    test('shows the whole project when the address says sprint=all', async () => {
      const { fetchMock } = await renderSprintBoard({
        url: `${PROJECT_URL}?sprint=all`,
      })

      expect(await screen.findByRole('radio', { name: 'Весь проєкт' })).toBeChecked()
      expect(boardRequests(fetchMock).map(({ search }) => search)).toEqual([
        '?sprint=all',
      ])
      expect(cardTitles()).toHaveLength(3)
      expect(screen.queryByText('Ship the footer')).toBeNull()
      expect(screen.queryByText(/поінтів/)).toBeNull()
      expect(screen.queryByRole('button', COMPLETE)).toBeNull()
    })

    test('puts the choice into the address and takes it out again', async () => {
      const { router } = await renderSprintBoard()

      fireEvent.click(await screen.findByRole('radio', { name: 'Весь проєкт' }))

      await waitFor(() => expect(cardTitles()).toHaveLength(3))
      expect(router.state.location.search).toEqual({ sprint: 'all' })

      fireEvent.click(screen.getByRole('radio', { name: 'Спринт 3' }))

      await waitFor(() => expect(cardTitles()).toHaveLength(2))
      expect(router.state.location.search).toEqual({})
    })

    test('drops the scope when the view of the project changes', async () => {
      const { router } = await renderSprintBoard({
        url: `${PROJECT_URL}?sprint=all`,
      })

      fireEvent.click(await screen.findByRole('radio', { name: 'Список' }))

      await screen.findByRole('region', { name: 'Список задач' })

      expect(router.state.location.search).toEqual({ view: 'list' })
    })

    describe('without an active sprint', () => {
      const PLANNED = [FIRST_SPRINT, SECOND_SPRINT]

      test('says so and shows the whole project below', async () => {
        await renderSprintBoard({ sprints: PLANNED })

        expect(
          await screen.findByText('Немає активного спринту. Почніть його в беклозі'),
        ).toBeVisible()
        expect(screen.queryByRole('radiogroup', SWITCH)).toBeNull()
        expect(cardTitles()).toHaveLength(3)
      })

      test('links to the backlog', async () => {
        const { router } = await renderSprintBoard({ sprints: PLANNED })

        fireEvent.click(await screen.findByRole('link', { name: 'До беклогу' }))

        expect(
          await screen.findByRole('region', { name: 'Беклог проєкту' }),
        ).toBeVisible()
        expect(router.state.location.search).toEqual({ view: 'backlog' })
      })

      test('says the same for the whole-project address', async () => {
        await renderSprintBoard({
          sprints: PLANNED,
          url: `${PROJECT_URL}?sprint=all`,
        })

        expect(await screen.findByRole('link', { name: 'До беклогу' })).toBeVisible()
      })
    })

    test('shows no header in a project without sprints', async () => {
      stubSprintsApi(WORKSPACE, [PROJECT], { tasks: TASKS, sprints: SPRINTS })

      await renderRoute(PROJECT_URL)
      await screen.findByRole('region', BOARD_REGION)

      expect(screen.queryByRole('radiogroup', SWITCH)).toBeNull()
      expect(screen.queryByRole('link', { name: 'До беклогу' })).toBeNull()
      expect(screen.queryByText(/поінтів/)).toBeNull()
    })

    describe('completing from the board', () => {
      test('moves the open tasks and lands on the backlog', async () => {
        const { router } = await renderSprintBoard()

        fireEvent.click(await screen.findByRole('button', COMPLETE))

        const dialog = await screen.findByRole('dialog', {
          name: 'Завершити спринт',
        })

        expect(within(dialog).getByText('Задач, що не завершені: 1')).toBeVisible()

        fireEvent.click(within(dialog).getByRole('button', { name: 'Завершити' }))

        expect(
          await screen.findByRole('region', { name: 'Беклог проєкту' }),
        ).toBeVisible()
        expect(router.state.location.search).toEqual({ view: 'backlog' })
        expect(
          await screen.findByRole('link', { name: 'Fix the menu' }),
        ).toBeVisible()
      })

      test('is not offered to a guest', async () => {
        await renderSprintBoard({ role: 'guest' })

        await screen.findByText('2 / 5 поінтів')

        expect(screen.queryByRole('button', COMPLETE)).toBeNull()
      })

      test('is not offered in an archived project', async () => {
        await renderSprintBoard({
          role: 'owner',
          url: '/workspaces/ada-lab/projects/OLD',
        })

        await screen.findByText('Sprint 3')

        expect(screen.queryByRole('button', { name: /Завершити спринт/ })).toBeNull()
      })
    })

    test('turns into the sprint board when another member starts a sprint', async () => {
      const { addSprint } = await renderSprintBoard({ sprints: [FIRST_SPRINT] })

      await screen.findByText('Немає активного спринту. Почніть його в беклозі')

      act(() => fakeSocket.serverConnects())
      addSprint(ACTIVE_SPRINT)
      act(() => {
        fakeSocket.serverEmits(SOCKET_EVENT.SPRINT_UPDATED, {
          originId: OTHER_TAB_ID,
          projectId: SPRINT_PROJECT.id,
          sprint: ACTIVE_SPRINT,
        })
      })

      expect(await screen.findByText('2 / 5 поінтів')).toBeVisible()
      await waitFor(() => expect(cardTitles()).toHaveLength(2))
    })

    test('counts the points of a done task the board no longer returns', async () => {
      const closedLongAgo: Task = {
        ...DONE_IN_SPRINT,
        id: 'b0000000-0000-4000-8000-00000000000a',
        number: 10,
        key: 'WEB-10',
        title: 'Closed three weeks ago',
        points: 4,
        closedAt: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString(),
      }

      stubSprintsApi(WORKSPACE, [SPRINT_PROJECT], {
        tasks: [IN_SPRINT, closedLongAgo],
        sprints: SPRINTS,
      })

      await renderRoute(PROJECT_URL)

      expect(await screen.findByText('4 / 5 поінтів')).toBeVisible()
      expect(cardTitles()).toEqual(['Fix the menu'])
    })

    test('shows an error with a retry when the sprints fail to load', async () => {
      const { failSprints } = stubSprintsApi(WORKSPACE, [SPRINT_PROJECT], {
        tasks: TASKS,
        sprints: SPRINTS,
      })

      failSprints(true)

      await renderRoute(PROJECT_URL)

      expect(await screen.findByText('Не вдалося завантажити спринт')).toBeVisible()
      expect(screen.queryByRole('radiogroup', SWITCH)).toBeNull()
      expect(await screen.findByRole('region', BOARD_REGION)).toBeVisible()

      failSprints(false)
      fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

      expect(await screen.findByRole('radiogroup', SWITCH)).toBeVisible()
      expect(screen.queryByText('Не вдалося завантажити спринт')).toBeNull()
    })
  })
  describe('burndown', () => {
    const BURNDOWN_BUTTON = { name: 'Burndown' }

    const STORAGE_KEY = 'atrium.burndown.ada-lab.WEB'

    function burndownRequests(
      fetchMock: Awaited<ReturnType<typeof renderSprintBoard>>['fetchMock'],
    ) {
      return fetchMock.mock.calls
        .map(([request]) => new URL(request.url))
        .filter(({ pathname }) => pathname.endsWith('/burndown'))
    }

    afterEach(() => {
      localStorage.clear()
      vi.useRealTimers()
    })

    test('is closed by default and asks for nothing', async () => {
      const { fetchMock } = await renderSprintBoard()

      const button = await screen.findByRole('button', BURNDOWN_BUTTON)

      expect(button).toHaveAttribute('aria-expanded', 'false')
      expect(screen.queryByRole('table', { name: /Burndown/ })).toBeNull()
      expect(burndownRequests(fetchMock)).toHaveLength(0)
    })

    test('opens from the button with the burndown of the active sprint', async () => {
      const { fetchMock } = await renderSprintBoard()

      fireEvent.click(await screen.findByRole('button', BURNDOWN_BUTTON))

      const table = await screen.findByRole('table', {
        name: 'Burndown спринту Sprint 3',
      })

      expect(screen.getByRole('button', BURNDOWN_BUTTON)).toHaveAttribute(
        'aria-expanded',
        'true',
      )
      expect(within(table).getAllByRole('row')).toHaveLength(4)
      expect(
        within(table)
          .getAllByRole('columnheader')
          .map(({ textContent }) => textContent),
      ).toEqual(['День', 'Залишилось', 'Обсяг', 'Ідеальна лінія'])

      const [request] = burndownRequests(fetchMock)

      expect(request?.pathname).toBe(`${SPRINTS_PATH}/${ACTIVE_SPRINT.id}/burndown`)
      expect(request?.searchParams.get('timeZone')).toBe(
        Intl.DateTimeFormat().resolvedOptions().timeZone,
      )
    })

    test('marks today on the chart', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 11, 2, 12))

      await renderSprintBoard()

      fireEvent.click(await screen.findByRole('button', BURNDOWN_BUTTON))

      await screen.findByRole('table', { name: 'Burndown спринту Sprint 3' })

      expect(screen.getByText('Сьогодні', { selector: 'text' })).toBeInTheDocument()
    })

    test('remembers the open state of a project in the browser', async () => {
      const first = await renderSprintBoard()

      fireEvent.click(await screen.findByRole('button', BURNDOWN_BUTTON))

      expect(localStorage.getItem(STORAGE_KEY)).toBe('open')

      first.unmount()

      await renderSprintBoard()

      expect(await screen.findByRole('button', BURNDOWN_BUTTON)).toHaveAttribute(
        'aria-expanded',
        'true',
      )
      expect(
        await screen.findByRole('table', { name: 'Burndown спринту Sprint 3' }),
      ).toBeInTheDocument()
    })

    test('remembers a closed state too', async () => {
      localStorage.setItem(STORAGE_KEY, 'open')

      await renderSprintBoard()

      fireEvent.click(await screen.findByRole('button', BURNDOWN_BUTTON))

      expect(localStorage.getItem(STORAGE_KEY)).toBe('closed')
      expect(screen.queryByRole('table', { name: /Burndown/ })).toBeNull()
    })

    test('does not take the state of another project', async () => {
      localStorage.setItem('atrium.burndown.ada-lab.OTHER', 'open')

      await renderSprintBoard()

      expect(await screen.findByRole('button', BURNDOWN_BUTTON)).toHaveAttribute(
        'aria-expanded',
        'false',
      )
    })

    test('treats a stored value that is not expected as closed', async () => {
      localStorage.setItem(STORAGE_KEY, 'maybe')

      await renderSprintBoard()

      expect(await screen.findByRole('button', BURNDOWN_BUTTON)).toHaveAttribute(
        'aria-expanded',
        'false',
      )
    })

    test('still toggles when the browser blocks the storage', async () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('blocked', 'SecurityError')
      })

      await renderSprintBoard()

      fireEvent.click(await screen.findByRole('button', BURNDOWN_BUTTON))

      expect(
        await screen.findByRole('table', { name: 'Burndown спринту Sprint 3' }),
      ).toBeInTheDocument()

      vi.restoreAllMocks()
    })

    test('refreshes an open burndown after a task event', async () => {
      const { fetchMock } = await renderSprintBoard()

      fireEvent.click(await screen.findByRole('button', BURNDOWN_BUTTON))

      await screen.findByRole('table', { name: 'Burndown спринту Sprint 3' })

      act(() => fakeSocket.serverConnects())
      act(() => {
        fakeSocket.serverEmits(SOCKET_EVENT.TASK_UPDATED, {
          originId: '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b',
          projectId: SPRINT_PROJECT.id,
          task: IN_SPRINT,
        })
      })

      await waitFor(() => expect(burndownRequests(fetchMock)).toHaveLength(2))
    })

    test('shows an error with a retry', async () => {
      const { failCharts } = await renderSprintBoard()

      failCharts(true)
      fireEvent.click(await screen.findByRole('button', BURNDOWN_BUTTON))

      expect(
        await screen.findByText('Не вдалося завантажити burndown'),
      ).toBeVisible()

      failCharts(false)
      fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

      expect(
        await screen.findByRole('table', { name: 'Burndown спринту Sprint 3' }),
      ).toBeInTheDocument()
    })

    test('is hidden for the whole project and without an active sprint', async () => {
      const { unmount } = await renderSprintBoard({
        url: `${PROJECT_URL}?sprint=all`,
      })

      expect(screen.queryByRole('button', BURNDOWN_BUTTON)).toBeNull()

      unmount()

      await renderSprintBoard({ sprints: [FIRST_SPRINT] })

      expect(screen.queryByRole('button', BURNDOWN_BUTTON)).toBeNull()
    })

    test('is shown to a guest too', async () => {
      await renderSprintBoard({ role: 'guest' })

      expect(await screen.findByRole('button', BURNDOWN_BUTTON)).toBeVisible()
    })

    test('is hidden in a project without sprints', async () => {
      stubSprintsApi(WORKSPACE, [PROJECT], { tasks: TASKS, sprints: SPRINTS })

      await renderRoute(PROJECT_URL)

      await screen.findByRole('region', BOARD_REGION)

      expect(screen.queryByRole('button', BURNDOWN_BUTTON)).toBeNull()
    })
  })
})
