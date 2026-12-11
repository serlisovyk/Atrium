import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { Task } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { BUG_LABEL, LABELS } from '@features/labels/testing'
import { ADMIN_MEMBER } from '@features/members/testing'
import { PROJECT } from '@features/projects/testing'
import {
  ACTIVE_SPRINT,
  FIRST_SPRINT,
  stubSprintsApi,
} from '@features/sprints/testing'
import {
  CONTACT_TASK,
  FOOTER_TASK,
  TASKS,
  TODO_STATUS,
  IN_PROGRESS_STATUS,
  stubTasksApi,
} from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const LIST_URL = `${PROJECT_URL}?view=list`

const RESET = { name: 'Скинути фільтри' }

type FetchMock = ReturnType<typeof stubTasksApi>['fetchMock']

function lastRequest(fetchMock: FetchMock) {
  const requests = fetchMock.mock.calls
    .map(([request]) => new URL(request.url))
    .filter(({ pathname, searchParams }) => {
      return pathname.endsWith('/projects/WEB/tasks') && searchParams.has('page')
    })
    .map(({ searchParams }) => Object.fromEntries(searchParams))

  return requests.at(-1)
}

async function renderFilters(
  url = LIST_URL,
  tasks: readonly Task[] = TASKS,
  isTable = true,
) {
  stubMatchMedia(isTable)

  const api = stubTasksApi(WORKSPACE, [PROJECT], { tasks, labels: LABELS })

  const rendered = await renderRoute(url)

  await screen.findByRole('combobox', { name: 'Статус' })

  return { ...api, ...rendered }
}

async function choose(field: string, option: string) {
  fireEvent.click(screen.getByRole('combobox', { name: field }))
  fireEvent.click(await screen.findByRole('option', { name: option }))
}

async function renderSprintFilters(url = LIST_URL, tasks: readonly Task[] = TASKS) {
  stubMatchMedia(true)

  const api = stubSprintsApi(WORKSPACE, [{ ...PROJECT, sprintsEnabled: true }], {
    tasks,
    sprints: [FIRST_SPRINT, ACTIVE_SPRINT],
  })

  const rendered = await renderRoute(url)

  await screen.findByRole('combobox', { name: 'Спринт' })

  return { ...api, ...rendered }
}

describe('TaskListFilters', () => {
  describe('by sprint', () => {
    test('exists only in a project with sprints', async () => {
      await renderFilters()

      expect(screen.queryByRole('combobox', { name: 'Спринт' })).toBeNull()
    })

    test('offers the backlog, the active sprint and every sprint', async () => {
      await renderSprintFilters()

      fireEvent.click(screen.getByRole('combobox', { name: 'Спринт' }))

      await screen.findByRole('option', { name: 'Sprint 1' })

      expect(
        screen
          .getAllByRole('option')
          .map((option) => option.getAttribute('aria-label')),
      ).toEqual(['Беклог', 'Активний спринт', 'Sprint 1', 'Sprint 3'])
    })

    test('puts the choice into the address and the request', async () => {
      const { router, fetchMock } = await renderSprintFilters()

      await choose('Спринт', 'Беклог')
      await choose('Спринт', 'Sprint 1')

      await waitFor(() =>
        expect(router.state.location.search).toEqual({
          view: 'list',
          sprint: `none,${FIRST_SPRINT.id}`,
        }),
      )
      await waitFor(() =>
        expect(lastRequest(fetchMock)).toMatchObject({
          sprint: `none,${FIRST_SPRINT.id}`,
        }),
      )
    })

    test('lists only the tasks of the sprint in the address and clears with the reset', async () => {
      await renderSprintFilters(`${LIST_URL}&sprint=${FIRST_SPRINT.id}`, [
        { ...FOOTER_TASK, sprintId: FIRST_SPRINT.id },
        CONTACT_TASK,
      ])

      await screen.findByRole('link', { name: 'Draw the footer' })

      expect(
        screen.queryByRole('link', { name: 'Write the contact page' }),
      ).toBeNull()

      fireEvent.click(screen.getByRole('button', RESET))

      expect(
        await screen.findByRole('link', { name: 'Write the contact page' }),
      ).toBeVisible()
    })
  })

  test('has a control for every filter and the search', async () => {
    await renderFilters()

    for (const name of ['Статус', 'Виконавець', 'Мітки', 'Пріоритет', 'Дедлайн']) {
      expect(screen.getByRole('combobox', { name })).toBeVisible()
    }

    expect(screen.getByRole('searchbox', { name: 'Пошук' })).toBeVisible()
    expect(screen.getByRole('button', RESET)).toBeDisabled()
  })

  test('has the same filters on a narrow screen', async () => {
    await renderFilters(LIST_URL, TASKS, false)

    expect(screen.getByRole('combobox', { name: 'Статус' })).toBeVisible()
    expect(screen.getByRole('searchbox', { name: 'Пошук' })).toBeVisible()
  })

  test('offers the statuses, the members, me and nobody as options', async () => {
    await renderFilters()

    fireEvent.click(screen.getByRole('combobox', { name: 'Статус' }))
    await screen.findByRole('option', { name: 'Backlog' })

    expect(
      screen
        .getAllByRole('option')
        .map((option) => option.getAttribute('aria-label')),
    ).toEqual(['Backlog', 'To do', 'In progress', 'Done'])

    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Статус' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('combobox', { name: 'Виконавець' }))

    const assignees = await screen.findAllByRole('option')

    expect(
      assignees.slice(0, 2).map((option) => option.getAttribute('aria-label')),
    ).toEqual(['Я', 'Не призначено'])
    expect(
      assignees.some(
        (option) => option.getAttribute('aria-label') === ADMIN_MEMBER.name,
      ),
    ).toBe(true)
  })

  test('puts a chosen status into the address and the request', async () => {
    const { router, fetchMock } = await renderFilters()

    await choose('Статус', 'To do')

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        view: 'list',
        statusId: TODO_STATUS.id,
      }),
    )
    await waitFor(() =>
      expect(lastRequest(fetchMock)).toMatchObject({ statusId: TODO_STATUS.id }),
    )
    expect(
      await screen.findByRole('button', { name: 'Прибрати: To do' }),
    ).toBeVisible()
  })

  test('joins several values of one filter into a comma-separated list', async () => {
    const { router } = await renderFilters()

    await choose('Статус', 'To do')
    await choose('Статус', 'In progress')

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        view: 'list',
        statusId: `${TODO_STATUS.id},${IN_PROGRESS_STATUS.id}`,
      }),
    )
  })

  test('filters by me, nobody, a member, labels, priority and deadline', async () => {
    const { router, fetchMock } = await renderFilters()

    await choose('Виконавець', 'Я')
    await choose('Виконавець', 'Не призначено')
    await choose('Виконавець', ADMIN_MEMBER.name)
    await choose('Мітки', 'bug')
    await choose('Пріоритет', 'Високий')
    await choose('Дедлайн', 'Прострочені')

    await waitFor(() =>
      expect(lastRequest(fetchMock)).toMatchObject({
        assignee: `me,none,${ADMIN_MEMBER.userId}`,
        labelId: BUG_LABEL.id,
        priority: 'high',
        deadline: 'overdue',
      }),
    )
    expect(router.state.location.search).toEqual({
      view: 'list',
      assignee: `me,none,${ADMIN_MEMBER.userId}`,
      labelId: BUG_LABEL.id,
      priority: 'high',
      deadline: 'overdue',
    })
  })

  test('clears one value with the remove button of its chip', async () => {
    const { router } = await renderFilters(`${LIST_URL}&priority=high,urgent`)

    fireEvent.click(await screen.findByRole('button', { name: 'Прибрати: Високий' }))

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        view: 'list',
        priority: 'urgent',
      }),
    )
  })

  test('opens a link with filters as the same filtered list', async () => {
    const { fetchMock } = await renderFilters(
      `${LIST_URL}&assignee=me&priority=high&deadline=overdue&statusId=${TODO_STATUS.id}&labelId=${BUG_LABEL.id}&search=foot`,
    )

    expect(await screen.findByRole('button', { name: 'Прибрати: Я' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Прибрати: Високий' })).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'Прибрати: Прострочені' }),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Прибрати: To do' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Прибрати: bug' })).toBeVisible()
    expect(screen.getByRole('searchbox', { name: 'Пошук' })).toHaveValue('foot')
    expect(screen.getAllByRole('button', RESET)[0]).toBeEnabled()
    expect(lastRequest(fetchMock)).toMatchObject({
      assignee: 'me',
      priority: 'high',
      deadline: 'overdue',
      statusId: TODO_STATUS.id,
      labelId: BUG_LABEL.id,
      search: 'foot',
    })
  })

  test('shows no chip for a status that the project does not have', async () => {
    await renderFilters(`${LIST_URL}&statusId=a0000000-0000-4000-8000-0000000000ff`)

    expect(screen.queryByRole('button', { name: /^Прибрати: / })).toBeNull()
  })

  test('goes back to the first page when a filter changes', async () => {
    const { router } = await renderFilters(`${LIST_URL}&page=2`)

    await choose('Пріоритет', 'Високий')

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        view: 'list',
        priority: 'high',
      }),
    )
  })

  test('searches 300 ms after the last keystroke and replaces the history entry', async () => {
    const { router, fetchMock } = await renderFilters()

    const searchbox = screen.getByRole('searchbox', { name: 'Пошук' })

    fireEvent.change(searchbox, { target: { value: 'f' } })
    fireEvent.change(searchbox, { target: { value: 'foot' } })

    expect(router.state.location.search).toEqual({ view: 'list' })

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        view: 'list',
        search: 'foot',
      }),
    )
    await waitFor(() =>
      expect(lastRequest(fetchMock)).toMatchObject({ search: 'foot' }),
    )
    expect(
      fetchMock.mock.calls.some(([request]) => {
        return new URL(request.url).searchParams.get('search') === 'f'
      }),
    ).toBe(false)
    expect(searchbox).toHaveValue('foot')
  })

  test('takes a search of spaces for no search', async () => {
    const { router } = await renderFilters(`${LIST_URL}&search=foot`)

    fireEvent.change(screen.getByRole('searchbox', { name: 'Пошук' }), {
      target: { value: '   ' },
    })

    await waitFor(() =>
      expect(router.state.location.search).toEqual({ view: 'list' }),
    )
  })

  test('resets the filters and the search and keeps the view and the sort', async () => {
    const { router } = await renderFilters(
      `${LIST_URL}&priority=high&search=foot&sort=title&direction=desc&page=2`,
    )

    fireEvent.click(
      (await screen.findAllByRole('button', RESET))[0] ?? document.body,
    )

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        view: 'list',
        sort: 'title',
        direction: 'desc',
      }),
    )
    expect(screen.getByRole('searchbox', { name: 'Пошук' })).toHaveValue('')
    expect(screen.queryByRole('button', { name: /^Прибрати: / })).toBeNull()
    expect(screen.getByRole('button', RESET)).toBeDisabled()
  })

  test('offers the reset in the nothing-found state', async () => {
    const { router } = await renderFilters(`${LIST_URL}&search=zzz`, [CONTACT_TASK])

    expect(await screen.findByText('Нічого не знайдено')).toBeVisible()

    const buttons = screen.getAllByRole('button', RESET)
    const emptyStateReset = buttons.at(-1)

    if (!emptyStateReset) throw new Error('No reset button')

    expect(buttons).toHaveLength(2)

    fireEvent.click(emptyStateReset)

    await waitFor(() =>
      expect(router.state.location.search).toEqual({ view: 'list' }),
    )
    expect(
      await screen.findByRole('table', { name: 'Задачі проєкту' }),
    ).toBeVisible()
  })

  test('follows the address when the back button changes it', async () => {
    const { router } = await renderFilters(`${LIST_URL}&search=foot`)

    act(() => router.history.push(LIST_URL))

    await waitFor(() =>
      expect(screen.getByRole('searchbox', { name: 'Пошук' })).toHaveValue(''),
    )
  })
})
