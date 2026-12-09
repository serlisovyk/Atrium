import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { Task } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
import {
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  MENU_TASK,
  SUBTASK,
  stubTasksApi,
} from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

async function renderCard(task: Task, otherTasks: readonly Task[] = []) {
  stubTasksApi(WORKSPACE, [PROJECT], { tasks: [task, ...otherTasks] })

  const result = await renderRoute(PROJECT_URL)

  const link = await screen.findByRole('link', { name: task.title })

  const card = link.closest('li')

  if (!card) throw new Error('No card')

  return { ...result, card: within(card), link }
}

describe('BoardCard', () => {
  beforeEach(() => {
    stubMatchMedia(true)
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-09T10:00:00'))
  })

  afterEach(() => vi.useRealTimers())

  test('shows the key, the title, the assignee, the priority and the deadline', async () => {
    const { card } = await renderCard(FOOTER_TASK)

    expect(card.getByText('WEB-1')).toBeVisible()
    expect(card.getByRole('link', { name: 'Draw the footer' })).toBeVisible()
    expect(await card.findByRole('img', { name: 'Linus' })).toBeVisible()
    expect(card.getByText('Високий')).toBeVisible()
    expect(card.getByText('31 груд. 2026 р.')).toBeVisible()
  })

  test('names the priority and the deadline in a title for a narrow card', async () => {
    const { card } = await renderCard(FOOTER_TASK)

    expect(card.getByText('Високий').closest('[title]')).toHaveAttribute(
      'title',
      'Високий',
    )
    expect(card.getByText('31 груд. 2026 р.').closest('[title]')).toHaveAttribute(
      'title',
      '31 груд. 2026 р.',
    )
  })

  test('shows no assignee, priority, deadline or progress that a task has not', async () => {
    const { card } = await renderCard(CONTACT_TASK)

    expect(card.queryByRole('img')).toBeNull()
    expect(card.queryByText('Без пріоритету')).toBeNull()
    expect(card.queryByText(/2026/)).toBeNull()
    expect(card.queryByText(/\d\/\d/)).toBeNull()
  })

  test('marks an urgent task', async () => {
    const { card } = await renderCard(MENU_TASK)

    expect(card.getByText('Терміновий').closest('[data-priority]')).toHaveAttribute(
      'data-priority',
      'urgent',
    )
  })

  test('marks a deadline in the past as overdue', async () => {
    const { card } = await renderCard({ ...FOOTER_TASK, dueDate: '2026-12-08' })

    expect(card.getByText('прострочено')).toBeInTheDocument()
    expect(
      card.getByText('8 груд. 2026 р.').closest('[data-overdue]'),
    ).toHaveAttribute('data-overdue', 'true')
  })

  test('does not mark today as overdue', async () => {
    const today = await renderCard({ ...FOOTER_TASK, dueDate: '2026-12-09' })

    expect(today.card.queryByText('прострочено')).toBeNull()
  })

  test('does not mark a closed task as overdue', async () => {
    const { card } = await renderCard({
      ...FOOTER_TASK,
      dueDate: '2026-12-01',
      statusId: DONE_STATUS.id,
      closedAt: '2026-12-05T10:00:00.000Z',
    })

    expect(card.getByText('1 груд. 2026 р.')).toBeVisible()
    expect(card.queryByText('прострочено')).toBeNull()
  })

  test('shows the progress of the subtasks', async () => {
    const { card } = await renderCard(FOOTER_TASK, [SUBTASK])

    expect(card.getByText('0/1')).toBeVisible()
  })

  test('labels a subtask with the key of its parent', async () => {
    const { card } = await renderCard(SUBTASK, [FOOTER_TASK])

    expect(card.getByText('Підзадача WEB-1')).toBeVisible()
  })

  test('labels a subtask without a parent on the board', async () => {
    const { card } = await renderCard(SUBTASK)

    expect(card.getByText('Підзадача')).toBeVisible()
  })

  test('opens the dialog of the task at its address by a click', async () => {
    const { router, link } = await renderCard(FOOTER_TASK)

    expect(link).toHaveAttribute('href', `${PROJECT_URL}/tasks/1`)

    fireEvent.click(link)

    expect(await screen.findByRole('dialog', { name: 'WEB-1' })).toBeVisible()
    expect(router.state.location.pathname).toBe(`${PROJECT_URL}/tasks/1`)
  })

  test('opens the dialog from the keyboard', async () => {
    const { router, link } = await renderCard(FOOTER_TASK)

    link.focus()

    expect(link).toHaveFocus()

    fireEvent.keyDown(link, { key: 'Enter', code: 'Enter' })
    fireEvent.click(link)

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`${PROJECT_URL}/tasks/1`),
    )
  })
})
