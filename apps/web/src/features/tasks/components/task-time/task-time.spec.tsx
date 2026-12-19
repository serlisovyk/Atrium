import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { TimeEntry } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  CONTACT_TASK,
  OTHER_TIME_ENTRY,
  OWN_TIME_ENTRY,
  SUBTASK,
  TASKS,
  TIME_ENTRIES,
  stubTasksApi,
  valueOfTerm,
} from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

async function renderTime(
  entries: readonly TimeEntry[] = TIME_ENTRIES,
  url = TASK_URL,
) {
  const api = stubTasksApi(WORKSPACE, [PROJECT], {
    tasks: [...TASKS, SUBTASK],
    timeEntries: entries,
  })

  const result = await renderRoute(url)

  const dialog = within(await screen.findByRole('dialog'))

  const section = within(await dialog.findByRole('region', { name: 'Час' }))

  return { ...api, ...result, dialog, section }
}

describe('TaskTime', () => {
  beforeEach(() => stubMatchMedia(true))

  test('shows the next page of the entries with the show-more button', async () => {
    const entries = Array.from({ length: 51 }, (_value, index) => ({
      ...OWN_TIME_ENTRY,
      id: `0195d6c0-0000-7000-8000-${String(index).padStart(12, '0')}`,
    }))

    const { section } = await renderTime(entries)

    const list = await section.findByRole('list', { name: 'Записи часу' })

    expect(within(list).getAllByRole('listitem')).toHaveLength(50)

    fireEvent.click(section.getByRole('button', { name: 'Показати ще' }))

    await waitFor(() => {
      expect(within(list).getAllByRole('listitem')).toHaveLength(51)
    })

    expect(section.queryByRole('button', { name: 'Показати ще' })).toBeNull()
  })

  test('shows the spent time against the estimate', async () => {
    const { section } = await renderTime([OWN_TIME_ENTRY])

    await section.findByRole('list', { name: 'Записи часу' })
    expect(valueOfTerm(section, 'Витрачено')).toBe('1г 30хв')
    expect(valueOfTerm(section, 'Оцінка')).toBe('1г 30хв')
    expect(section.queryByText(/Перевитрата/)).not.toBeInTheDocument()
  })

  test('fills the bar with the share of the estimate that was spent', async () => {
    const { section } = await renderTime([OTHER_TIME_ENTRY])

    const bar = await section.findByRole('progressbar', {
      name: 'Витрачено від оцінки',
    })

    expect(bar).toHaveAttribute('aria-valuenow', '30')
    expect(bar).toHaveAttribute('aria-valuemax', '90')
    expect(bar).toHaveAttribute('aria-valuetext', '30хв з 1г 30хв')
  })

  test('shows the overrun in words and on the bar', async () => {
    const { section } = await renderTime()

    expect(await section.findByText('Перевитрата: +30хв')).toBeVisible()
    expect(valueOfTerm(section, 'Витрачено')).toBe('2г')

    const bar = section.getByRole('progressbar', { name: 'Витрачено від оцінки' })

    expect(bar).toHaveAttribute('aria-valuenow', '90')
    expect(bar).toHaveAttribute('aria-valuemax', '90')
    expect(bar).toHaveAttribute('aria-valuetext', '2г з 1г 30хв')
  })

  test('has no bar and no estimate for a task without an estimate', async () => {
    const { section } = await renderTime(
      [{ ...OWN_TIME_ENTRY, taskId: CONTACT_TASK.id }],
      '/workspaces/ada-lab/projects/WEB/tasks/2',
    )

    await section.findByRole('list', { name: 'Записи часу' })
    expect(valueOfTerm(section, 'Оцінка')).toBe('—')
    expect(section.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(section.queryByText(/Перевитрата/)).not.toBeInTheDocument()
  })

  test('shows the time with the subtasks apart for a task that has subtasks', async () => {
    const { section } = await renderTime([
      OWN_TIME_ENTRY,
      { ...OTHER_TIME_ENTRY, taskId: SUBTASK.id },
    ])

    await section.findByText('З підзадачами')

    expect(valueOfTerm(section, 'Витрачено')).toBe('1г 30хв')
    expect(valueOfTerm(section, 'З підзадачами')).toBe('2г')
  })

  test('does not show the subtasks line for a task without subtasks', async () => {
    const { section } = await renderTime(
      [{ ...OWN_TIME_ENTRY, taskId: CONTACT_TASK.id }],
      '/workspaces/ada-lab/projects/WEB/tasks/2',
    )

    await section.findByRole('list', { name: 'Записи часу' })

    expect(section.queryByText('З підзадачами')).not.toBeInTheDocument()
  })

  test('does not show the subtasks line for a subtask', async () => {
    const { section } = await renderTime(
      [{ ...OTHER_TIME_ENTRY, taskId: SUBTASK.id }],
      '/workspaces/ada-lab/projects/WEB/tasks/5',
    )

    await section.findByRole('list', { name: 'Записи часу' })

    expect(section.queryByText('З підзадачами')).not.toBeInTheDocument()
  })

  test('lists the entries, the newest day first, with who, when, how long and why', async () => {
    const { section } = await renderTime()

    const list = within(await section.findByRole('list', { name: 'Записи часу' }))

    const rows = list.getAllByRole('listitem')

    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('Ada')
    expect(rows[0]).toHaveTextContent(/10 груд\. 2026/)
    expect(rows[0]).toHaveTextContent('1г 30хв')
    expect(rows[0]).toHaveTextContent('Review of the layout')
    expect(rows[1]).toHaveTextContent('Grace')
    expect(rows[1]).toHaveTextContent(/9 груд\. 2026/)
    expect(rows[1]).toHaveTextContent('30хв')
  })

  test('names an author whose account is gone', async () => {
    const { section } = await renderTime([{ ...OWN_TIME_ENTRY, author: null }])

    expect(await section.findByText('Видалений користувач')).toBeVisible()
  })

  test('says so when the task has no entries', async () => {
    const { section } = await renderTime([])

    expect(await section.findByText('Записів часу ще немає')).toBeVisible()
    expect(
      section.queryByRole('list', { name: 'Записи часу' }),
    ).not.toBeInTheDocument()
  })

  test('shows a skeleton while the entries load and the summary meanwhile', async () => {
    const api = stubTasksApi(WORKSPACE, [PROJECT], {
      tasks: TASKS,
      timeEntries: [OWN_TIME_ENTRY],
    })

    const answer = api.fetchMock.getMockImplementation()

    const { promise: gate, resolve: release } = Promise.withResolvers<undefined>()

    api.fetchMock.mockImplementation(async (request) => {
      if (new URL(request.url).pathname.endsWith('/time-entries')) await gate

      return answer?.(request) ?? Promise.reject(new Error('no answer'))
    })

    await renderRoute(TASK_URL)

    const dialog = within(await screen.findByRole('dialog'))

    const section = within(await dialog.findByRole('region', { name: 'Час' }))

    expect(
      await section.findByRole('status', { name: 'Завантаження записів часу' }),
    ).toBeVisible()
    expect(valueOfTerm(section, 'Оцінка')).toBe('1г 30хв')
    expect(
      section.queryByRole('list', { name: 'Записи часу' }),
    ).not.toBeInTheDocument()

    release(undefined)

    expect(await section.findByText('Review of the layout')).toBeVisible()
    expect(
      section.queryByRole('status', { name: 'Завантаження записів часу' }),
    ).not.toBeInTheDocument()
  })

  test('offers a retry when the entries do not load', async () => {
    const api = stubTasksApi(WORKSPACE, [PROJECT], { tasks: TASKS })

    api.failTimeEntries(true)

    await renderRoute(TASK_URL)

    const dialog = within(await screen.findByRole('dialog'))

    const section = within(await dialog.findByRole('region', { name: 'Час' }))

    expect(
      await section.findByText('Не вдалося завантажити записи часу'),
    ).toBeVisible()

    api.failTimeEntries(false)
    api.setTimeEntries([OWN_TIME_ENTRY])

    section.getByRole('button', { name: 'Спробувати ще раз' }).click()

    expect(await section.findByText('Review of the layout')).toBeVisible()
  })
})
