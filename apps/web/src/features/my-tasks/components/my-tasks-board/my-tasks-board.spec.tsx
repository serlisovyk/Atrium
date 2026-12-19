import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { MyTask, Status, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { stubBoardLayout } from '@features/board/testing'
import { PROJECT, SECOND_PROJECT } from '@features/projects/testing'
import {
  BACKLOG_STATUS,
  DONE_STATUS,
  IN_PROGRESS_STATUS,
  STATUSES,
  TASKS,
  TODO_STATUS,
  patchesOf,
} from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  MY_TASKS,
  STARTED_MY_TASK,
  UNSTARTED_MY_TASK,
  stubMyTasksApi,
} from '../../testing'

const BOARD_URL = '/workspaces/ada-lab/my-tasks?view=board'

const SECOND_STATUSES_PATH = `/api/v1/workspaces/ada-lab/projects/${SECOND_PROJECT.key}/statuses`

const MY_TASKS_PATH = '/api/v1/workspaces/ada-lab/my-tasks'

const SPACE = { code: 'Space', key: ' ' }
const ARROW_DOWN = { code: 'ArrowDown', key: 'ArrowDown' }
const ARROW_RIGHT = { code: 'ArrowRight', key: 'ArrowRight' }
const ESCAPE = { code: 'Escape', key: 'Escape' }

const COLUMN_NAMES = ['Беклог', 'Не розпочато', 'В роботі', 'Готово']

const NO_STATUS = 'У проєкті немає статусу для цієї колонки'

const REVIEW_STATUS: Status = {
  ...IN_PROGRESS_STATUS,
  id: 'a0000000-0000-4000-8000-000000000010',
  name: 'Review',
}

interface RenderBoardOptions {
  role?: WorkspaceRole
  myTasks?: readonly MyTask[]
  statuses?: readonly Status[]
  projectStatuses?: Readonly<Record<string, readonly Status[]>>
}

async function renderBoard({
  role = 'member',
  myTasks = MY_TASKS,
  statuses = STATUSES,
  projectStatuses,
}: RenderBoardOptions = {}) {
  const api = stubMyTasksApi({ ...WORKSPACE, role }, [PROJECT, SECOND_PROJECT], {
    myTasks,
    tasks: TASKS,
    statuses,
    projectStatuses,
  })

  const rendered = await renderRoute(BOARD_URL)

  await screen.findByRole('region', { name: 'Дошка задач' })

  return { ...api, ...rendered }
}

async function findColumn(name: string) {
  const heading = await screen.findByRole('heading', { level: 2, name })

  const column = heading.closest('section')

  if (!column) throw new Error(`No column ${name}`)

  return within(column)
}

async function titlesIn(name: string) {
  const column = await findColumn(name)

  return column.queryAllByRole('link').map((link) => link.textContent)
}

function press(key: { code: string; key: string }) {
  fireEvent.keyDown(document, key)
}

function settle() {
  return act(() => new Promise((resolve) => setTimeout(resolve, 0)))
}

async function statusesLoaded(
  fetchMock: Awaited<ReturnType<typeof renderBoard>>['fetchMock'],
) {
  await waitFor(() => {
    expect(countRequests(fetchMock, SECOND_STATUSES_PATH)).toBe(1)
  })

  const index = fetchMock.mock.calls.findIndex(([request]) => {
    return new URL(request.url).pathname === SECOND_STATUSES_PATH
  })

  await fetchMock.mock.results[index]?.value

  await settle()
}

async function pickUp(title: string) {
  const link = await screen.findByRole('link', { name: title })

  link.focus()

  fireEvent.keyDown(link, SPACE)

  await screen.findByText(new RegExp(`«${title}»`))

  await settle()
}

describe('MyTasksBoard', () => {
  beforeEach(() => {
    stubMatchMedia(true)
    stubBoardLayout()
  })

  afterEach(() => vi.restoreAllMocks())

  describe('the layout', () => {
    test('shows the four columns in the order of the board, with their counts', async () => {
      await renderBoard()

      const headings = await screen.findAllByRole('heading', { level: 2 })

      expect(headings.map(({ textContent }) => textContent)).toEqual(COLUMN_NAMES)
      expect((await findColumn('Не розпочато')).getByText('2')).toBeVisible()
    })

    test('puts each task in the column of its status, ordered by the deadline', async () => {
      await renderBoard()

      expect(await titlesIn('Беклог')).toEqual(['An old idea'])
      expect(await titlesIn('Не розпочато')).toEqual([
        'Ship the build',
        'Draw the footer',
      ])
      expect(await titlesIn('В роботі')).toEqual(['Fix the menu'])
      expect(await titlesIn('Готово')).toEqual(['Sign the contract'])
    })

    test('shows the key and the project on a card', async () => {
      await renderBoard()

      const column = await findColumn('Не розпочато')

      expect(column.getByText('WEB-1')).toBeVisible()
      expect(column.getByText('Website')).toBeVisible()
      expect(column.getByText('MOB-11')).toBeVisible()
      expect(column.getByText('Mobile app')).toBeVisible()
    })

    test('keeps an empty column and says it is empty', async () => {
      await renderBoard({ myTasks: [UNSTARTED_MY_TASK] })

      expect((await findColumn('В роботі')).getByText('Немає задач')).toBeVisible()
    })

    test('opens a task at the address of its project', async () => {
      const { router } = await renderBoard()

      fireEvent.click(await screen.findByRole('link', { name: 'Fix the menu' }))

      await waitFor(() => {
        expect(router.state.location.pathname).toBe(
          '/workspaces/ada-lab/projects/WEB/tasks/3',
        )
      })
    })

    test('shows the empty state when there are no tasks', async () => {
      stubMyTasksApi(WORKSPACE, [PROJECT], { myTasks: [] })

      await renderRoute(BOARD_URL)

      expect(await screen.findByText('У вас немає задач')).toBeVisible()
    })

    test('shows a skeleton while the tasks load', async () => {
      const api = stubMyTasksApi(WORKSPACE, [PROJECT], { myTasks: MY_TASKS })

      const release = holdRequests(api.fetchMock, MY_TASKS_PATH)

      await renderRoute(BOARD_URL)

      expect(
        await screen.findByRole('status', { name: 'Завантаження задач' }),
      ).toBeVisible()

      release()

      expect(
        await screen.findByRole('region', { name: 'Дошка задач' }),
      ).toBeVisible()
    })

    test('shows an error with a retry when the tasks fail to load', async () => {
      const api = stubMyTasksApi(WORKSPACE, [PROJECT], { myTasks: MY_TASKS })

      api.failMyTasks(true)

      await renderRoute(BOARD_URL)

      expect(await screen.findByText('Не вдалося завантажити задачі')).toBeVisible()

      api.failMyTasks(false)

      fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

      expect(
        await screen.findByRole('region', { name: 'Дошка задач' }),
      ).toBeVisible()
    })
  })

  describe('the view switch', () => {
    test('chooses the board by the address and the list without it', async () => {
      stubMyTasksApi(WORKSPACE, [PROJECT, SECOND_PROJECT], { myTasks: MY_TASKS })

      await renderRoute('/workspaces/ada-lab/my-tasks')

      expect(await screen.findByRole('radio', { name: 'Список' })).toBeChecked()
      expect(await screen.findByRole('region', { name: 'В роботі' })).toBeVisible()
      expect(screen.queryByRole('region', { name: 'Дошка задач' })).toBeNull()
    })

    test('goes into the address and out of it again', async () => {
      stubMyTasksApi(WORKSPACE, [PROJECT, SECOND_PROJECT], { myTasks: MY_TASKS })

      const { router } = await renderRoute('/workspaces/ada-lab/my-tasks')

      fireEvent.click(await screen.findByRole('radio', { name: 'Дошка' }))

      expect(
        await screen.findByRole('region', { name: 'Дошка задач' }),
      ).toBeVisible()
      expect(router.state.location.search).toEqual({ view: 'board' })

      fireEvent.click(screen.getByRole('radio', { name: 'Список' }))

      expect(
        await screen.findByRole('region', { name: 'Не розпочаті' }),
      ).toBeVisible()
      expect(router.state.location.search).toEqual({})
    })

    test('takes an unknown view for the list', async () => {
      stubMyTasksApi(WORKSPACE, [PROJECT], { myTasks: MY_TASKS })

      await renderRoute('/workspaces/ada-lab/my-tasks?view=table')

      expect(await screen.findByRole('radio', { name: 'Список' })).toBeChecked()
    })
  })

  describe('drag and drop', () => {
    test('a move sets the first status of the column and shows the card there at once', async () => {
      const { fetchMock, holdUpdate } = await renderBoard()

      const release = holdUpdate()

      await pickUp('Draw the footer')

      press(ARROW_RIGHT)

      await screen.findByText(/над «Fix the menu»/)

      press(SPACE)

      await waitFor(async () =>
        expect(await titlesIn('В роботі')).toEqual([
          'Draw the footer',
          'Fix the menu',
        ]),
      )
      expect(await titlesIn('Не розпочато')).toEqual(['Ship the build'])

      release()

      await waitFor(async () => expect(await patchesOf(fetchMock)).toHaveLength(1))
      expect(await patchesOf(fetchMock)).toEqual([
        { statusId: IN_PROGRESS_STATUS.id },
      ])
      expect(await titlesIn('В роботі')).toEqual(['Draw the footer', 'Fix the menu'])
    })

    test('a move sets the first status of the category by rank', async () => {
      const { fetchMock } = await renderBoard({
        statuses: [
          BACKLOG_STATUS,
          TODO_STATUS,
          REVIEW_STATUS,
          IN_PROGRESS_STATUS,
          DONE_STATUS,
        ],
      })

      await pickUp('Draw the footer')

      press(ARROW_RIGHT)

      await screen.findByText(/над «Fix the menu»/)

      press(SPACE)

      await waitFor(async () => expect(await patchesOf(fetchMock)).toHaveLength(1))
      expect(await patchesOf(fetchMock)).toEqual([{ statusId: REVIEW_STATUS.id }])
    })

    test('a move sets the first status of the column in the project of the task, not of another project', async () => {
      const { fetchMock } = await renderBoard({
        statuses: [...STATUSES, REVIEW_STATUS],
        projectStatuses: {
          [PROJECT.key]: STATUSES,
          [SECOND_PROJECT.key]: [TODO_STATUS, REVIEW_STATUS, DONE_STATUS],
        },
      })

      await statusesLoaded(fetchMock)

      await pickUp('Ship the build')

      press(ARROW_RIGHT)

      await screen.findByText(/над «Fix the menu»/)

      press(SPACE)

      await waitFor(async () => expect(await patchesOf(fetchMock)).toHaveLength(1))
      expect(await patchesOf(fetchMock)).toEqual([{ statusId: REVIEW_STATUS.id }])
    })

    test('moves a card into an empty column', async () => {
      const { fetchMock } = await renderBoard({ myTasks: [STARTED_MY_TASK] })

      await pickUp('Fix the menu')

      press(ARROW_RIGHT)

      await screen.findByText(/над «Готово»/)

      press(SPACE)

      await waitFor(async () => expect(await patchesOf(fetchMock)).toHaveLength(1))
      expect(await patchesOf(fetchMock)).toEqual([{ statusId: DONE_STATUS.id }])
    })

    test('blocks a column the project of the task has no status for, and sends nothing', async () => {
      const { fetchMock } = await renderBoard({
        statuses: [BACKLOG_STATUS, TODO_STATUS, DONE_STATUS],
      })

      expect(screen.queryByText(NO_STATUS)).toBeNull()

      await pickUp('Draw the footer')

      expect(await screen.findByText(NO_STATUS)).toBeVisible()
      expect((await findColumn('В роботі')).getByText(NO_STATUS)).toBeVisible()

      press(ARROW_RIGHT)

      await screen.findByText(/над «Fix the menu»/)

      press(SPACE)

      await screen.findByText(/покладено/)

      expect(await patchesOf(fetchMock)).toEqual([])
      expect(await titlesIn('Не розпочато')).toContain('Draw the footer')
      expect(screen.queryByText(NO_STATUS)).toBeNull()
    })

    test('keeps the order inside a column: a drop within it changes and sends nothing', async () => {
      const { fetchMock } = await renderBoard()

      const order = await titlesIn('Не розпочато')

      await pickUp('Draw the footer')

      press(ARROW_DOWN)

      press(SPACE)

      await screen.findByText(/покладено/)

      expect(await patchesOf(fetchMock)).toEqual([])
      expect(await titlesIn('Не розпочато')).toEqual(order)
    })

    test('puts the card back on Escape and sends nothing', async () => {
      const { fetchMock } = await renderBoard()

      await pickUp('Draw the footer')

      press(ARROW_RIGHT)

      await screen.findByText(/над «Fix the menu»/)

      press(ESCAPE)

      expect(
        await screen.findByText('Переміщення «Draw the footer» скасовано.'),
      ).toBeVisible()
      expect(await patchesOf(fetchMock)).toEqual([])
      expect(await titlesIn('Не розпочато')).toContain('Draw the footer')
    })

    test('returns the card and says why when the server refuses', async () => {
      const { failUpdate, fetchMock } = await renderBoard()

      failUpdate(true)

      await pickUp('Draw the footer')

      press(ARROW_RIGHT)

      await screen.findByText(/над «Fix the menu»/)

      press(SPACE)

      expect(
        await screen.findByText(
          'Не вдалося перемістити задачу. Щось пішло не так. Спробуйте ще раз',
        ),
      ).toBeVisible()
      expect(await patchesOf(fetchMock)).toHaveLength(1)
      expect(await titlesIn('Не розпочато')).toContain('Draw the footer')
      expect(await titlesIn('В роботі')).toEqual(['Fix the menu'])
    })

    test('lets a guest move a task assigned to them and not another one', async () => {
      const own: MyTask = {
        ...UNSTARTED_MY_TASK,
        task: { ...UNSTARTED_MY_TASK.task, assigneeId: AUTH_RESPONSE.user.id },
      }

      const { fetchMock } = await renderBoard({
        role: 'guest',
        myTasks: [own, STARTED_MY_TASK],
      })

      const foreign = await screen.findByRole('link', { name: 'Fix the menu' })

      foreign.focus()
      fireEvent.keyDown(foreign, SPACE)
      await settle()

      expect(screen.queryByText(/Взято/)).toBeNull()

      await pickUp('Draw the footer')

      press(ARROW_RIGHT)

      await screen.findByText(/над «Fix the menu»/)

      press(SPACE)

      await waitFor(async () => expect(await patchesOf(fetchMock)).toHaveLength(1))
      expect(await patchesOf(fetchMock)).toEqual([
        { statusId: IN_PROGRESS_STATUS.id },
      ])
    })
  })
})
