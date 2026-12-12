import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { QueryClient } from '@tanstack/react-query'
import type { BoardResponse, Status, Task, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { API_QUERY_KEYS } from '@shared/config'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { OWNER_MEMBER } from '@features/members/testing'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { ACTIVE_SPRINT, stubSprintsApi } from '@features/sprints/testing'
import {
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  IN_PROGRESS_STATUS,
  MENU_TASK,
  STATUSES,
  TODO_STATUS,
  stubTasksApi,
} from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { stubBoardLayout } from '../../testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const MOVE_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/ada-lab\/projects\/WEB\/tasks\/\d+\/move$/

const SPACE = { code: 'Space', key: ' ' }
const ARROW_DOWN = { code: 'ArrowDown', key: 'ArrowDown' }
const ARROW_LEFT = { code: 'ArrowLeft', key: 'ArrowLeft' }
const ARROW_RIGHT = { code: 'ArrowRight', key: 'ArrowRight' }
const ESCAPE = { code: 'Escape', key: 'Escape' }

const OVER_CONTACT = '«Draw the footer» над «Write the contact page».'

const TASKS = [FOOTER_TASK, CONTACT_TASK, MENU_TASK]

const SPRINT_PROJECT = { ...PROJECT, sprintsEnabled: true }

const IN_SPRINT = { ...FOOTER_TASK, sprintId: ACTIVE_SPRINT.id }

const MENU_IN_SPRINT = { ...MENU_TASK, sprintId: ACTIVE_SPRINT.id }

const SPRINT_TASKS = [IN_SPRINT, CONTACT_TASK, MENU_IN_SPRINT]

interface RenderBoardOptions {
  role?: WorkspaceRole
  tasks?: readonly Task[]
  statuses?: readonly Status[]
}

async function renderBoard({
  role = 'member',
  tasks = TASKS,
  statuses = STATUSES,
}: RenderBoardOptions = {}) {
  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    tasks,
    statuses,
  })

  const result = await renderRoute(PROJECT_URL)

  await screen.findByRole('heading', { level: 2, name: 'To do' })

  return { ...api, ...result }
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

async function pickUp(title: string) {
  const link = await screen.findByRole('link', { name: title })

  link.focus()

  fireEvent.keyDown(link, SPACE)

  await screen.findByText(new RegExp(`«${title}»`))

  await settle()
}

type FetchMock = Awaited<ReturnType<typeof renderBoard>>['fetchMock']

function moveRequests(fetchMock: FetchMock) {
  return fetchMock.mock.calls
    .map(([request]) => request)
    .filter(({ method, url }) => {
      return method === 'POST' && MOVE_PATH_PATTERN.test(new URL(url).pathname)
    })
}

describe('Board drag and drop', () => {
  beforeEach(() => {
    stubMatchMedia(true)
    stubBoardLayout()
  })

  afterEach(() => vi.restoreAllMocks())

  test('puts a card in its new place before the server answers and keeps it there', async () => {
    const { fetchMock, holdMove } = await renderBoard()

    const release = holdMove()

    await pickUp('Draw the footer')

    press(ARROW_DOWN)

    await screen.findByText(OVER_CONTACT)

    press(SPACE)

    await waitFor(() => expect(moveRequests(fetchMock)).toHaveLength(1))

    expect(await titlesIn('To do')).toEqual([
      'Write the contact page',
      'Draw the footer',
    ])
    await expect(moveRequests(fetchMock)[0]?.clone().json()).resolves.toEqual({
      statusId: TODO_STATUS.id,
      beforeId: CONTACT_TASK.id,
      afterId: null,
    })

    release()

    await waitFor(async () =>
      expect(await titlesIn('To do')).toEqual([
        'Write the contact page',
        'Draw the footer',
      ]),
    )
  })

  test('moves a card to another column, above the card it reaches', async () => {
    const { fetchMock } = await renderBoard()

    await pickUp('Draw the footer')

    press(ARROW_RIGHT)

    await waitFor(async () =>
      expect(await titlesIn('In progress')).toEqual([
        'Draw the footer',
        'Fix the menu',
      ]),
    )

    press(SPACE)

    await waitFor(() => expect(moveRequests(fetchMock)).toHaveLength(1))
    await expect(moveRequests(fetchMock)[0]?.clone().json()).resolves.toEqual({
      statusId: IN_PROGRESS_STATUS.id,
      beforeId: null,
      afterId: MENU_TASK.id,
    })
    expect(await titlesIn('To do')).toEqual(['Write the contact page'])
  })

  test('moves a card into an empty column', async () => {
    const { fetchMock } = await renderBoard()

    await pickUp('Fix the menu')

    press(ARROW_RIGHT)

    await waitFor(async () =>
      expect(await titlesIn('Done')).toEqual(['Fix the menu']),
    )

    press(SPACE)

    await waitFor(() => expect(moveRequests(fetchMock)).toHaveLength(1))
    expect(moveRequests(fetchMock)[0]?.url).toContain('/tasks/3/move')
    await expect(moveRequests(fetchMock)[0]?.clone().json()).resolves.toEqual({
      statusId: DONE_STATUS.id,
      beforeId: null,
      afterId: null,
    })
    expect((await findColumn('In progress')).getByText('Немає задач')).toBeVisible()
  })

  test('returns the card and says why when the server refuses', async () => {
    const { failMove, fetchMock } = await renderBoard()

    failMove(true)

    await pickUp('Draw the footer')

    press(ARROW_DOWN)

    await screen.findByText(OVER_CONTACT)

    press(SPACE)

    expect(
      await screen.findByText(
        'Не вдалося перемістити задачу. Щось пішло не так. Спробуйте ще раз',
      ),
    ).toBeVisible()
    expect(moveRequests(fetchMock)).toHaveLength(1)
    expect(await titlesIn('To do')).toEqual([
      'Draw the footer',
      'Write the contact page',
    ])
  })

  test('sends nothing when the card is dropped where it was', async () => {
    const { fetchMock } = await renderBoard()

    await pickUp('Draw the footer')

    press(SPACE)

    await screen.findByText(/покладено/)

    expect(moveRequests(fetchMock)).toHaveLength(0)
  })

  test('puts the card back on Escape and sends nothing', async () => {
    const { fetchMock } = await renderBoard()

    await pickUp('Draw the footer')

    press(ARROW_DOWN)

    await screen.findByText(OVER_CONTACT)

    press(ESCAPE)

    expect(
      await screen.findByText('Переміщення «Draw the footer» скасовано.'),
    ).toBeVisible()
    expect(await titlesIn('To do')).toEqual([
      'Draw the footer',
      'Write the contact page',
    ])
    expect(moveRequests(fetchMock)).toHaveLength(0)
  })

  test('announces where the card is over and where it was dropped', async () => {
    await renderBoard()

    await pickUp('Draw the footer')

    press(ARROW_DOWN)

    expect(
      await screen.findByText('«Draw the footer» над «Write the contact page».'),
    ).toBeVisible()

    press(SPACE)

    expect(
      await screen.findByText(
        '«Draw the footer» покладено: колонка «To do», позиція 2 з 2.',
      ),
    ).toBeVisible()
  })

  test('lets a guest take only the tasks assigned to them', async () => {
    const own: Task = { ...CONTACT_TASK, assigneeId: OWNER_MEMBER.userId }

    await renderBoard({ role: 'guest', tasks: [FOOTER_TASK, own] })

    const foreign = await screen.findByRole('link', { name: 'Draw the footer' })

    foreign.focus()

    fireEvent.keyDown(foreign, SPACE)

    expect(foreign).not.toHaveAttribute('aria-describedby')
    await settle()

    expect(screen.queryByText(/«/)).toBeNull()

    await pickUp('Write the contact page')
  })

  test('has no dragging on an archived project', async () => {
    stubTasksApi(WORKSPACE, [ARCHIVED_PROJECT], {
      tasks: [{ ...FOOTER_TASK, key: 'OLD-1' }],
    })

    await renderRoute('/workspaces/ada-lab/projects/OLD')

    const link = await screen.findByRole('link', { name: 'Draw the footer' })

    link.focus()

    fireEvent.keyDown(link, SPACE)

    expect(link).not.toHaveAttribute('aria-describedby')
    await settle()

    expect(screen.queryByText(/«/)).toBeNull()
  })

  describe('columns', () => {
    const POSITION_PATH_PATTERN =
      /^\/api\/v1\/workspaces\/ada-lab\/projects\/WEB\/statuses\/[^/]+\/position$/

    function columnNames() {
      return screen
        .getAllByRole('heading', { level: 2 })
        .map(({ textContent }) => textContent)
    }

    function positionRequests(fetchMock: FetchMock) {
      return fetchMock.mock.calls
        .map(([request]) => request)
        .filter(({ method, url }) => {
          return (
            method === 'PATCH' && POSITION_PATH_PATTERN.test(new URL(url).pathname)
          )
        })
    }

    async function pickUpColumn(name: string) {
      const handle = await screen.findByRole('button', { name })

      handle.focus()

      fireEvent.keyDown(handle, SPACE)

      await screen.findByText(new RegExp(`«${name}»`))

      await settle()
    }

    test('moves a column before the server answers and sends the column before it', async () => {
      const { fetchMock, holdMove } = await renderBoard({ role: 'owner' })

      const release = holdMove()

      await pickUpColumn('To do')

      press(ARROW_RIGHT)

      await screen.findByText('«To do» над «In progress».')

      press(SPACE)

      await waitFor(() => expect(positionRequests(fetchMock)).toHaveLength(1))

      expect(columnNames()).toEqual(['Backlog', 'In progress', 'To do', 'Done'])
      expect(positionRequests(fetchMock)[0]?.url).toContain(
        `/statuses/${TODO_STATUS.id}/`,
      )
      await expect(positionRequests(fetchMock)[0]?.clone().json()).resolves.toEqual({
        afterId: IN_PROGRESS_STATUS.id,
      })

      release()

      await waitFor(() =>
        expect(columnNames()).toEqual(['Backlog', 'In progress', 'To do', 'Done']),
      )
    })

    test('moves a column by one place at a time on a wide board with cards in every column', async () => {
      const review: Status = {
        ...IN_PROGRESS_STATUS,
        id: 'a0000000-0000-4000-8000-000000000005',
        name: 'In review',
      }

      const cancelled: Status = {
        ...DONE_STATUS,
        id: 'a0000000-0000-4000-8000-000000000006',
        name: 'Cancelled',
      }

      const statuses = [...STATUSES, review, cancelled]

      const tasks = statuses.flatMap((status, column) =>
        [0, 1, 2, 3].map((row) => ({
          ...CONTACT_TASK,
          id: `b1000000-0000-4000-8000-0000000${column}${row}000`,
          number: 10 + column * 4 + row,
          key: `WEB-${10 + column * 4 + row}`,
          title: `${status.name} card ${row}`,
          statusId: status.id,
        })),
      )

      await renderBoard({ role: 'owner', statuses, tasks })

      await pickUpColumn('Backlog')

      press(ARROW_RIGHT)

      await screen.findByText('«Backlog» над «To do».')

      press(ARROW_RIGHT)

      await screen.findByText('«Backlog» над «In progress».')

      press(ARROW_LEFT)

      await screen.findByText('«Backlog» над «To do».')
    })

    test('shows the new order in the very render the column is dropped in', async () => {
      const { holdMove } = await renderBoard({ role: 'owner' })

      holdMove()

      await pickUpColumn('To do')

      press(ARROW_RIGHT)

      await screen.findByText('«To do» над «In progress».')

      press(SPACE)

      expect(columnNames()).toEqual(['Backlog', 'In progress', 'To do', 'Done'])
    })

    test('announces where the column was dropped', async () => {
      await renderBoard({ role: 'admin' })

      await pickUpColumn('To do')

      press(ARROW_RIGHT)

      await screen.findByText('«To do» над «In progress».')

      press(SPACE)

      expect(
        await screen.findByText('Колонку «To do» покладено: позиція 3 з 4.'),
      ).toBeVisible()
    })

    test('returns the column and says why when the server refuses', async () => {
      const { failMove, fetchMock } = await renderBoard({ role: 'owner' })

      failMove(true)

      await pickUpColumn('To do')

      press(ARROW_RIGHT)

      await screen.findByText('«To do» над «In progress».')

      press(SPACE)

      expect(
        await screen.findByText(
          'Не вдалося перемістити колонку. Щось пішло не так. Спробуйте ще раз',
        ),
      ).toBeVisible()
      expect(positionRequests(fetchMock)).toHaveLength(1)
      expect(columnNames()).toEqual(['Backlog', 'To do', 'In progress', 'Done'])
    })

    test('sends nothing when the column is dropped where it was', async () => {
      const { fetchMock } = await renderBoard({ role: 'owner' })

      await pickUpColumn('To do')

      press(SPACE)

      await screen.findByText(/покладено/)

      expect(positionRequests(fetchMock)).toHaveLength(0)
    })

    test.each(['member', 'guest'] as const)(
      'is not offered to a %s',
      async (role) => {
        await renderBoard({ role })

        expect(screen.queryByRole('button', { name: 'To do' })).toBeNull()
        expect(
          screen.getByRole('heading', { level: 2, name: 'To do' }),
        ).toBeVisible()
      },
    )

    test('is not offered on an archived project', async () => {
      stubTasksApi(WORKSPACE, [ARCHIVED_PROJECT], {
        tasks: [{ ...FOOTER_TASK, key: 'OLD-1' }],
      })

      await renderRoute('/workspaces/ada-lab/projects/OLD')

      expect(
        await screen.findByRole('heading', { level: 2, name: 'To do' }),
      ).toBeVisible()
      expect(screen.queryByRole('button', { name: 'To do' })).toBeNull()
    })
  })

  describe('with sprints', () => {
    async function renderSprintBoard(url: string) {
      const api = stubSprintsApi(WORKSPACE, [SPRINT_PROJECT], {
        tasks: SPRINT_TASKS,
        sprints: [ACTIVE_SPRINT],
      })

      const result = await renderRoute(url)

      await screen.findByRole('heading', { level: 2, name: 'To do' })

      return { ...api, ...result }
    }

    function cachedTitles(queryClient: QueryClient, sprint?: string) {
      const key = API_QUERY_KEYS.projectBoard('ada-lab', 'WEB', sprint)

      const board = queryClient.getQueryData<BoardResponse>(key)

      return board?.tasks.map(({ title }) => title)
    }

    test('returns the card in the whole-project scope when the server refuses', async () => {
      const { failMove } = await renderSprintBoard(`${PROJECT_URL}?sprint=all`)

      failMove(true)

      await pickUp('Draw the footer')

      press(ARROW_DOWN)

      await screen.findByText(OVER_CONTACT)

      press(SPACE)

      expect(
        await screen.findByText(
          'Не вдалося перемістити задачу. Щось пішло не так. Спробуйте ще раз',
        ),
      ).toBeVisible()
      expect(await titlesIn('To do')).toEqual([
        'Draw the footer',
        'Write the contact page',
      ])
    })

    test('moves the card only in the cached boards that hold it and its neighbours', async () => {
      const { fetchMock, holdMove, queryClient } =
        await renderSprintBoard(PROJECT_URL)

      fireEvent.click(await screen.findByRole('radio', { name: 'Весь проєкт' }))

      await screen.findByRole('link', { name: 'Write the contact page' })

      const release = holdMove()

      await pickUp('Draw the footer')

      press(ARROW_DOWN)

      await screen.findByText(OVER_CONTACT)

      press(SPACE)

      await waitFor(() => expect(moveRequests(fetchMock)).toHaveLength(1))

      expect(await titlesIn('To do')).toEqual([
        'Write the contact page',
        'Draw the footer',
      ])
      expect(cachedTitles(queryClient, 'all')).toEqual([
        'Write the contact page',
        'Draw the footer',
        'Fix the menu',
      ])
      expect(cachedTitles(queryClient)).toEqual(['Draw the footer', 'Fix the menu'])

      release()
    })
  })
})
