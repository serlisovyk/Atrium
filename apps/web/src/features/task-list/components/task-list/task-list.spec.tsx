import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { Task } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { REDUCED_MOTION_QUERY } from '@shared/constants'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { toRect } from '@shared/testing/to-rect'
import {
  BUG_LABEL,
  DESIGN_LABEL,
  DOCS_LABEL,
  LABELS,
} from '@features/labels/testing'
import { REGULAR_MEMBER } from '@features/members/testing'
import { PROJECT } from '@features/projects/testing'
import {
  CONTACT_TASK,
  FOOTER_TASK,
  SUBTASK,
  TASKS,
  stubTasksApi,
} from '@features/tasks/testing'
import {
  FIRST_SPRINT,
  SECOND_SPRINT,
  stubSprintsApi,
} from '@features/sprints/testing'
import { formatCalendarDate } from '@shared/utils/format-calendar-date'
import { WORKSPACE } from '@features/workspaces/testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const LIST_URL = `${PROJECT_URL}?view=list`

const TABLE = { name: 'Задачі проєкту' }

type FetchMock = ReturnType<typeof stubTasksApi>['fetchMock']

function listRequests(fetchMock: FetchMock) {
  return fetchMock.mock.calls
    .map(([request]) => new URL(request.url))
    .filter(({ pathname, searchParams }) => {
      return pathname.endsWith('/projects/WEB/tasks') && searchParams.has('page')
    })
    .map(({ searchParams }) => Object.fromEntries(searchParams))
}

function lastRequest(fetchMock: FetchMock) {
  return listRequests(fetchMock).at(-1)
}

async function renderList(
  url = LIST_URL,
  tasks: readonly Task[] = TASKS,
  isTable = true,
) {
  stubMatchMedia(isTable)

  const api = stubTasksApi(WORKSPACE, [PROJECT], { tasks, labels: LABELS })

  const rendered = await renderRoute(url)

  return { ...api, ...rendered }
}

function makeTasks(count: number) {
  return Array.from({ length: count }, (_value, index): Task => {
    const number = index + 1

    return {
      ...CONTACT_TASK,
      id: `b0000000-0000-4000-8000-${String(number).padStart(12, '0')}`,
      number,
      key: `WEB-${number}`,
      title: `Task ${number}`,
    }
  })
}

const SPRINT_PROJECT = { ...PROJECT, sprintsEnabled: true }

describe('The assignee in the list', () => {
  test('has the picture from the loaded members', async () => {
    stubMatchMedia(true)
    stubTasksApi(WORKSPACE, [PROJECT], {
      tasks: [FOOTER_TASK],
      members: [{ ...REGULAR_MEMBER, avatarUrl: 'https://s.test/a.webp' }],
    })

    await renderRoute(LIST_URL)

    const table = await screen.findByRole('table', TABLE)

    const avatar = await within(table).findByRole('img', {
      name: REGULAR_MEMBER.name,
    })

    expect(avatar.querySelector('img')).toHaveAttribute(
      'src',
      'https://s.test/a.webp',
    )
  })
})

async function renderSprintList(tasks: readonly Task[], isTable = true) {
  stubMatchMedia(isTable)

  const api = stubSprintsApi(WORKSPACE, [SPRINT_PROJECT], { tasks })

  const rendered = await renderRoute(LIST_URL)

  return { ...api, ...rendered }
}

describe('TaskList', () => {
  describe('sprints', () => {
    test('shows the sprint of a task in a column, empty for the backlog', async () => {
      await renderSprintList([
        { ...FOOTER_TASK, sprintId: SECOND_SPRINT.id },
        CONTACT_TASK,
      ])

      const table = await screen.findByRole('table', TABLE)

      const row = await within(table).findByRole('row', { name: /WEB-1 / })

      expect(await within(row).findByText('Sprint 2')).toBeVisible()
      expect(
        within(table).getByRole('columnheader', { name: 'Спринт' }),
      ).toBeVisible()
      expect(
        within(within(table).getByRole('row', { name: /WEB-2 / })).queryByText(
          /Sprint/,
        ),
      ).toBeNull()
    })

    test('has no sprint column in a project without sprints', async () => {
      await renderList()

      await screen.findByRole('table', TABLE)

      expect(screen.queryByRole('columnheader', { name: 'Спринт' })).toBeNull()
    })

    test('shows the sprint on a card', async () => {
      await renderSprintList([{ ...FOOTER_TASK, sprintId: FIRST_SPRINT.id }], false)

      const list = await screen.findByRole('list', TABLE)

      expect(await within(list).findByText('Sprint 1')).toBeVisible()
    })
  })

  describe('table', () => {
    test('shows a row per task with its fields', async () => {
      await renderList()

      const table = await screen.findByRole('table', TABLE)

      await within(table).findAllByText('Linus')

      const row = within(table).getByRole('row', { name: /WEB-1 / })

      expect(within(row).getByText('WEB-1')).toBeVisible()
      expect(
        within(row).getByRole('link', { name: 'Draw the footer' }),
      ).toHaveAttribute('href', expect.stringContaining(`${PROJECT_URL}/tasks/1`))
      expect(within(row).getByText('To do')).toBeVisible()
      expect(within(row).getByText('Linus')).toBeVisible()
      expect(within(row).getByText('Високий')).toBeVisible()
      expect(
        within(row).getByText(formatCalendarDate('2026-12-31', 'uk')),
      ).toBeVisible()
      expect(within(row).getByText('1г 30хв')).toBeVisible()
      expect(within(table).getAllByRole('row')).toHaveLength(TASKS.length + 1)
    })

    test('leaves the cells of a task without values empty', async () => {
      await renderList()

      const table = await screen.findByRole('table', TABLE)

      const row = await within(table).findByRole('row', { name: /WEB-2 / })

      expect(within(row).queryByText('Linus')).toBeNull()
      expect(within(row).queryByText('Без пріоритету')).toBeNull()
      expect(within(row).queryByText('1г 30хв')).toBeNull()
    })

    test('shows the points of a task in a column of their own', async () => {
      await renderList(LIST_URL, [{ ...FOOTER_TASK, points: 8 }, CONTACT_TASK])

      const table = await screen.findByRole('table', TABLE)

      const row = await within(table).findByRole('row', { name: /WEB-1 / })

      expect(within(row).getByText('8')).toBeVisible()
      expect(
        within(table).getByRole('columnheader', { name: 'Поінти' }),
      ).toBeVisible()
      expect(
        within(within(table).getByRole('row', { name: /WEB-2 / })).queryByText('8'),
      ).toBeNull()
    })

    test('shows the labels of a task, two chips and the rest as a count', async () => {
      const task = {
        ...FOOTER_TASK,
        labelIds: [BUG_LABEL.id, DOCS_LABEL.id, DESIGN_LABEL.id],
      }

      await renderList(LIST_URL, [task])

      const table = await screen.findByRole('table', TABLE)

      const row = await within(table).findByRole('row', { name: /WEB-1 / })

      expect(await within(row).findByText('bug')).toBeVisible()
      expect(within(row).getByText('design')).toBeVisible()
      expect(within(row).getByText('+1')).toBeVisible()
    })

    test('marks a blocked task in its row and no other', async () => {
      await renderList(LIST_URL, [{ ...FOOTER_TASK, isBlocked: true }, CONTACT_TASK])

      const table = await screen.findByRole('table', TABLE)

      const blocked = await within(table).findByRole('row', { name: /WEB-1 / })

      expect(within(blocked).getByText('Заблоковано')).toBeVisible()
      expect(
        within(within(table).getByRole('row', { name: /WEB-2 / })).queryByText(
          'Заблоковано',
        ),
      ).toBeNull()
    })

    test('marks a blocked task on its card', async () => {
      await renderList(
        LIST_URL,
        [{ ...FOOTER_TASK, isBlocked: true }, CONTACT_TASK],
        false,
      )

      const list = await screen.findByRole('list', TABLE)

      const cards = await within(list).findAllByRole('listitem')

      const texts = cards.map((card) => within(card).queryByText('Заблоковано'))

      expect(texts).toHaveLength(2)
      expect(texts[0]).toBeVisible()
      expect(texts[1]).toBeNull()
    })

    test('says a subtask is one of its parent', async () => {
      await renderList(LIST_URL, [FOOTER_TASK, SUBTASK])

      const table = await screen.findByRole('table', TABLE)

      expect(await within(table).findByText('Підзадача WEB-1')).toBeVisible()
    })

    test('asks for the first page with the date of the browser', async () => {
      const { fetchMock } = await renderList()

      await screen.findByRole('table', TABLE)

      const request = lastRequest(fetchMock)

      expect(request).toMatchObject({ page: '1' })
      expect(request?.today).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(request).not.toHaveProperty('sort')
      expect(request).not.toHaveProperty('view')
    })

    test('asks for what the address says', async () => {
      const { fetchMock } = await renderList(
        `${LIST_URL}&sort=dueDate&direction=desc&page=2&search=foot&priority=high,urgent`,
      )

      await waitFor(() => expect(listRequests(fetchMock)).not.toHaveLength(0))

      expect(lastRequest(fetchMock)).toMatchObject({
        sort: 'dueDate',
        direction: 'desc',
        page: '2',
        search: 'foot',
        priority: 'high,urgent',
      })
    })

    test('opens the task dialog from a row and returns to the same list', async () => {
      const { router } = await renderList(`${LIST_URL}&priority=high`)

      fireEvent.click(await screen.findByRole('link', { name: 'Draw the footer' }))

      expect(await screen.findByRole('dialog', { name: 'WEB-1' })).toBeVisible()
      expect(router.state.location.search).toEqual({
        view: 'list',
        priority: 'high',
      })

      fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))

      expect(await screen.findByRole('table', TABLE)).toBeVisible()
      expect(router.state.location.pathname).toBe(PROJECT_URL)
      expect(router.state.location.search).toEqual({
        view: 'list',
        priority: 'high',
      })
    })

    test('refreshes the list when a task is changed in the dialog', async () => {
      await renderList()

      fireEvent.click(await screen.findByRole('link', { name: 'Draw the footer' }))

      const dialog = await screen.findByRole('dialog', { name: 'WEB-1' })

      const title = await within(dialog).findByLabelText('Назва')

      fireEvent.focus(title)
      fireEvent.change(title, { target: { value: 'Draw the header' } })
      fireEvent.blur(title)

      expect(
        await screen.findByRole('link', { name: 'Draw the header' }),
      ).toBeVisible()
    })
  })

  describe('sorting', () => {
    function getHeader(name: string) {
      return screen.getByRole('columnheader', { name })
    }

    test('names no sorted column when the address has no sort', async () => {
      await renderList()

      await screen.findByRole('table', TABLE)

      for (const header of screen.getAllByRole('columnheader')) {
        expect(header).not.toHaveAttribute('aria-sort')
      }
    })

    test('sorts by a header ascending, then descending, then clears it', async () => {
      const { router, fetchMock } = await renderList()

      await screen.findByRole('table', TABLE)

      const sortByTitle = () => {
        fireEvent.click(within(getHeader('Назва')).getByRole('button'))
      }

      sortByTitle()

      await waitFor(() =>
        expect(getHeader('Назва')).toHaveAttribute('aria-sort', 'ascending'),
      )
      expect(router.state.location.search).toEqual({ view: 'list', sort: 'title' })
      await waitFor(() =>
        expect(lastRequest(fetchMock)).toMatchObject({ sort: 'title' }),
      )

      sortByTitle()

      await waitFor(() =>
        expect(getHeader('Назва')).toHaveAttribute('aria-sort', 'descending'),
      )
      expect(router.state.location.search).toEqual({
        view: 'list',
        sort: 'title',
        direction: 'desc',
      })
      await waitFor(() =>
        expect(lastRequest(fetchMock)).toMatchObject({
          sort: 'title',
          direction: 'desc',
        }),
      )

      sortByTitle()

      await waitFor(() =>
        expect(getHeader('Назва')).not.toHaveAttribute('aria-sort'),
      )
      expect(router.state.location.search).toEqual({ view: 'list' })
    })

    test('marks only the sorted column', async () => {
      await renderList(`${LIST_URL}&sort=dueDate`)

      await screen.findByRole('table', TABLE)

      expect(getHeader('Дедлайн')).toHaveAttribute('aria-sort', 'ascending')
      expect(getHeader('Назва')).not.toHaveAttribute('aria-sort')
    })

    test('offers no sort on the assignee, the points and the labels', async () => {
      await renderList()

      await screen.findByRole('table', TABLE)

      expect(within(getHeader('Поінти')).queryByRole('button')).toBeNull()
      expect(within(getHeader('Виконавець')).queryByRole('button')).toBeNull()
      expect(within(getHeader('Мітки')).queryByRole('button')).toBeNull()
    })

    test('goes back to the first page when the sort changes', async () => {
      const { router } = await renderList(`${LIST_URL}&page=2`, makeTasks(120))

      await screen.findByRole('table', TABLE)

      fireEvent.click(within(getHeader('Ключ')).getByRole('button'))

      await waitFor(() =>
        expect(router.state.location.search).toEqual({
          view: 'list',
          sort: 'number',
        }),
      )
    })
  })

  describe('pages', () => {
    test('shows the pager when there is more than one page', async () => {
      await renderList(LIST_URL, makeTasks(120))

      expect(await screen.findByText('Сторінка 1 з 3')).toBeVisible()
    })

    test('has no pager for one page', async () => {
      await renderList()

      await screen.findByRole('table', TABLE)

      expect(screen.queryByRole('navigation', { name: 'Сторінки' })).toBeNull()
    })

    test('changes the page in the address and asks for it', async () => {
      const { router, fetchMock } = await renderList(LIST_URL, makeTasks(120))

      fireEvent.click(await screen.findByRole('button', { name: 'Далі' }))

      expect(await screen.findByText('Сторінка 2 з 3')).toBeVisible()
      expect(router.state.location.search).toEqual({ view: 'list', page: 2 })
      expect(lastRequest(fetchMock)).toMatchObject({ page: '2' })
    })

    test('takes a page past the end to the last page', async () => {
      const { router } = await renderList(`${LIST_URL}&page=9`, makeTasks(120))

      expect(await screen.findByText('Сторінка 3 з 3')).toBeVisible()
      expect(router.state.location.search).toEqual({ view: 'list', page: 3 })
    })
  })

  describe('scroll', () => {
    const scrollIntoView = vi.fn()
    const shownAtScroll: boolean[] = []

    function placeListTop(top: number) {
      scrollIntoView.mockImplementation(() => {
        shownAtScroll.push(Boolean(screen.queryByText('Task 51')))
      })
      Element.prototype.scrollIntoView = scrollIntoView

      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
        toRect(0, top, 800, 600),
      )
    }

    function setReducedMotion(matches: boolean) {
      stubMatchMedia(false, { [REDUCED_MOTION_QUERY]: matches })
    }

    afterEach(() => {
      scrollIntoView.mockReset()
      shownAtScroll.length = 0
      vi.restoreAllMocks()
    })

    test('keeps the window where it is when a header sorts the table', async () => {
      const { router } = await renderList()

      await screen.findByRole('table', TABLE)

      const navigate = vi.spyOn(router, 'navigate')

      fireEvent.click(
        within(screen.getByRole('columnheader', { name: 'Назва' })).getByRole(
          'button',
        ),
      )

      await waitFor(() => expect(navigate).toHaveBeenCalled())
      expect(navigate).toHaveBeenCalledWith(
        expect.objectContaining({ resetScroll: false }),
      )
    })

    test('keeps the window where it is when a card select sorts the list', async () => {
      const { router } = await renderList(LIST_URL, TASKS, false)

      await screen.findByRole('list', TABLE)

      const navigate = vi.spyOn(router, 'navigate')

      fireEvent.change(screen.getByLabelText('Сортування'), {
        target: { value: 'dueDate' },
      })

      await waitFor(() => expect(navigate).toHaveBeenCalled())
      expect(navigate).toHaveBeenCalledWith(
        expect.objectContaining({ resetScroll: false }),
      )
      expect(scrollIntoView).not.toHaveBeenCalled()
    })

    test('scrolls smoothly to the top of the table when the pager is used below it', async () => {
      placeListTop(-300)

      const { router } = await renderList(LIST_URL, makeTasks(120))

      setReducedMotion(false)
      const navigate = vi.spyOn(router, 'navigate')

      fireEvent.click(await screen.findByRole('button', { name: 'Далі' }))

      expect(await screen.findByText('Сторінка 2 з 3')).toBeVisible()
      expect(navigate).toHaveBeenCalledWith(
        expect.objectContaining({ resetScroll: false }),
      )
      await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1))
      expect(shownAtScroll).toEqual([true])
      expect(scrollIntoView).toHaveBeenCalledWith({
        block: 'start',
        behavior: 'smooth',
      })
    })

    test('scrolls to the top of the cards without animation under reduced motion', async () => {
      placeListTop(-300)

      await renderList(LIST_URL, makeTasks(120), false)

      setReducedMotion(true)

      fireEvent.click(await screen.findByRole('button', { name: 'Далі' }))

      expect(await screen.findByText('Сторінка 2 з 3')).toBeVisible()
      await waitFor(() =>
        expect(scrollIntoView).toHaveBeenCalledWith({
          block: 'start',
          behavior: 'auto',
        }),
      )
    })

    test('stays put when the pager is used with the top of the table in view', async () => {
      placeListTop(120)

      await renderList(LIST_URL, makeTasks(120))

      fireEvent.click(await screen.findByRole('button', { name: 'Далі' }))

      expect(await screen.findByText('Сторінка 2 з 3')).toBeVisible()
      expect(await screen.findByText('Task 51')).toBeVisible()
      expect(scrollIntoView).not.toHaveBeenCalled()
    })
  })

  describe('states', () => {
    test('shows a skeleton while the tasks load', async () => {
      stubMatchMedia(true)

      const { fetchMock } = stubTasksApi(WORKSPACE, [PROJECT], { tasks: TASKS })

      const release = holdRequests(
        fetchMock,
        '/api/v1/workspaces/ada-lab/projects/WEB/tasks',
      )

      await renderRoute(LIST_URL)

      expect(
        await screen.findByRole('status', { name: 'Завантаження задач' }),
      ).toBeVisible()
      expect(screen.queryByRole('table')).toBeNull()

      release()

      expect(await screen.findByRole('table', TABLE)).toBeVisible()
    })

    test('says the project has no tasks', async () => {
      await renderList(LIST_URL, [])

      expect(await screen.findByText('У проєкті ще немає задач')).toBeVisible()
      await waitFor(() =>
        expect(screen.queryByText('Нічого не знайдено')).toBeNull(),
      )
      expect(screen.queryByRole('table')).toBeNull()
    })

    test('says nothing was found when a search matches no task', async () => {
      await renderList(`${LIST_URL}&search=zzz`)

      expect(await screen.findByText('Нічого не знайдено')).toBeVisible()
      expect(screen.queryByText('У проєкті ще немає задач')).toBeNull()
    })

    test('shows an error with a retry when the tasks fail to load', async () => {
      stubMatchMedia(true)

      const api = stubTasksApi(WORKSPACE, [PROJECT], { tasks: TASKS })

      api.failTasks(true)

      await renderRoute(LIST_URL)

      expect(await screen.findByText('Не вдалося завантажити задачі')).toBeVisible()

      api.failTasks(false)

      fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

      expect(await screen.findByRole('table', TABLE)).toBeVisible()
    })

    test('shows how many tasks were found', async () => {
      await renderList(`${LIST_URL}&priority=urgent`)

      expect(await screen.findByText('Знайдено задач: 1')).toBeVisible()
    })
  })

  describe('cards', () => {
    test('shows a list of cards, not a table, on a narrow screen', async () => {
      await renderList(LIST_URL, TASKS, false)

      const list = await screen.findByRole('list', TABLE)

      expect(screen.queryByRole('table')).toBeNull()
      expect(within(list).getAllByRole('listitem')).toHaveLength(TASKS.length)
    })

    test('shows the key and title, then status, assignee, priority and due date', async () => {
      await renderList(LIST_URL, TASKS, false)

      const list = await screen.findByRole('list', TABLE)

      await within(list).findAllByText('Linus')

      const [card] = within(list).getAllByRole('listitem')

      if (!card) throw new Error('No card')

      expect(within(card).getByText('WEB-1')).toBeVisible()
      expect(
        within(card).getByRole('link', { name: 'Draw the footer' }),
      ).toBeVisible()
      expect(within(card).getByText('To do')).toBeVisible()
      expect(within(card).getByText('Linus')).toBeVisible()
      expect(within(card).getByText('Високий')).toBeVisible()
      expect(
        within(card).getByText(formatCalendarDate('2026-12-31', 'uk')),
      ).toBeVisible()
      expect(within(card).queryByText('1г 30хв')).toBeNull()
    })

    test('shows the points of a card', async () => {
      await renderList(LIST_URL, [{ ...FOOTER_TASK, points: 13 }], false)

      const list = await screen.findByRole('list', TABLE)

      expect(await within(list).findByText('13')).toBeVisible()
      expect(within(list).getByText('Поінти:')).toBeInTheDocument()
    })

    test('sorts by a field and a direction chosen in selects', async () => {
      const { router, fetchMock } = await renderList(LIST_URL, TASKS, false)

      await screen.findByRole('list', TABLE)

      const field = screen.getByLabelText('Сортування')
      const direction = screen.getByLabelText('Напрямок')

      expect(field).toHaveValue('')
      expect(direction).toBeDisabled()

      fireEvent.change(field, { target: { value: 'dueDate' } })

      await waitFor(() =>
        expect(router.state.location.search).toEqual({
          view: 'list',
          sort: 'dueDate',
        }),
      )
      expect(direction).toBeEnabled()

      fireEvent.change(direction, { target: { value: 'desc' } })

      await waitFor(() =>
        expect(lastRequest(fetchMock)).toMatchObject({
          sort: 'dueDate',
          direction: 'desc',
        }),
      )

      fireEvent.change(field, { target: { value: '' } })

      await waitFor(() =>
        expect(router.state.location.search).toEqual({ view: 'list' }),
      )
    })

    test('has no column headers', async () => {
      await renderList(LIST_URL, TASKS, false)

      await screen.findByRole('list', TABLE)

      expect(screen.queryByRole('columnheader')).toBeNull()
    })
  })
})
