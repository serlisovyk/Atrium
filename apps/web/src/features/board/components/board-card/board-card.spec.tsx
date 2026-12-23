import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { Label, Task, Timer } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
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
  DONE_STATUS,
  FOOTER_TASK,
  MENU_TASK,
  SUBTASK,
  createTimer,
  stubTasksApi,
} from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const TASKS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks'

async function renderCard(
  task: Task,
  otherTasks: readonly Task[] = [],
  labels: readonly Label[] = LABELS,
  timer: Timer | null = null,
) {
  const api = stubTasksApi(WORKSPACE, [PROJECT], {
    tasks: [task, ...otherTasks],
    labels,
  })

  api.setTimer(timer)

  const result = await renderRoute(PROJECT_URL)

  const link = await screen.findByRole('link', { name: task.title })

  const card = link.closest('li')

  if (!card) throw new Error('No card')

  return { ...result, fetchMock: api.fetchMock, card: within(card), link }
}

describe('BoardCard', () => {
  beforeEach(() => {
    stubMatchMedia(true)
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-09T10:00:00'))
  })

  afterEach(() => vi.useRealTimers())

  test('shows the picture of the assignee from the loaded members', async () => {
    stubTasksApi(WORKSPACE, [PROJECT], {
      tasks: [FOOTER_TASK],
      members: [{ ...REGULAR_MEMBER, avatarUrl: 'https://s.test/a.webp' }],
    })

    await renderRoute(PROJECT_URL)

    const link = await screen.findByRole('link', { name: FOOTER_TASK.title })
    const card = link.closest('li')

    if (!card) throw new Error('No card')

    const avatar = await within(card).findByRole('img', {
      name: REGULAR_MEMBER.name,
    })

    expect(avatar.querySelector('img')).toHaveAttribute(
      'src',
      'https://s.test/a.webp',
    )
  })

  test('shows a paper clip with the number of attachments', async () => {
    const { card } = await renderCard({ ...FOOTER_TASK, attachmentCount: 3 })

    expect(card.getByText('3 вкладення')).toBeInTheDocument()
    expect(card.getByText('3')).toBeVisible()
  })

  test('shows no paper clip for a task without attachments', async () => {
    const { card } = await renderCard(FOOTER_TASK)

    expect(card.queryByText(/вкладен/)).not.toBeInTheDocument()
  })

  test('shows the key, the title, the assignee, the priority and the deadline', async () => {
    const { card } = await renderCard(FOOTER_TASK)

    expect(card.getByText('WEB-1')).toBeVisible()
    expect(card.getByRole('link', { name: 'Draw the footer' })).toBeVisible()
    expect(await card.findByRole('img', { name: 'Linus' })).toBeVisible()
    expect(card.getByText('Високий')).toBeVisible()
    expect(card.getByText('31 груд. 2026 р.')).toBeVisible()
  })

  test('marks a blocked task and says why in a hint', async () => {
    const { card } = await renderCard({ ...FOOTER_TASK, isBlocked: true })

    const mark = card.getByText('Заблоковано')

    expect(mark).toBeVisible()
    expect(card.getByRole('tooltip', { hidden: true })).toHaveTextContent(
      'Чекає на іншу незакриту задачу. Яку саме, видно в зв’язках задачі',
    )
  })

  test('shows no mark on a task that is not blocked', async () => {
    const { card } = await renderCard(FOOTER_TASK)

    expect(card.queryByText('Заблоковано')).toBeNull()
  })

  test('carries the colour of its status for the stripe', async () => {
    const { link } = await renderCard(FOOTER_TASK)

    const content = link.closest('li')?.firstElementChild

    expect(content).toHaveAttribute('data-status', 'blue')
  })

  test('marks the card of the task that has the timer of the person', async () => {
    const { card } = await renderCard(
      FOOTER_TASK,
      [],
      LABELS,
      createTimer(FOOTER_TASK),
    )

    expect(await card.findByText('Таймер іде')).toBeInTheDocument()
  })

  test('does not mark the card of a task without the timer', async () => {
    const { card } = await renderCard(
      FOOTER_TASK,
      [CONTACT_TASK],
      LABELS,
      createTimer(CONTACT_TASK),
    )

    await waitFor(() => {
      expect(screen.getByText('Таймер іде')).toBeInTheDocument()
    })
    expect(card.queryByText('Таймер іде')).not.toBeInTheDocument()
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

  test('shows the points of a task that has them', async () => {
    const { card } = await renderCard({ ...FOOTER_TASK, points: 5 })

    expect(card.getByText('Поінти:')).toBeInTheDocument()
    expect(card.getByText('5')).toBeVisible()
  })

  test('shows no points for a task without them', async () => {
    const { card } = await renderCard(FOOTER_TASK)

    expect(card.queryByText('Поінти:')).toBeNull()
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

  test('shows the labels of a task as chips', async () => {
    const { card } = await renderCard({
      ...FOOTER_TASK,
      labelIds: [BUG_LABEL.id, DOCS_LABEL.id],
    })

    const labels = await card.findByRole('list', { name: 'Мітки' })

    expect(within(labels).getAllByRole('listitem')).toHaveLength(2)
    expect(within(labels).getByText('bug')).toBeVisible()
    expect(within(labels).getByText('docs')).toBeVisible()
    expect(card.queryByText(/^\+\d/)).toBeNull()
  })

  test('shows two labels and the count of the rest, with every name in a tooltip', async () => {
    const { card } = await renderCard({
      ...FOOTER_TASK,
      labelIds: [BUG_LABEL.id, DESIGN_LABEL.id, DOCS_LABEL.id],
    })

    const labels = await card.findByRole('list', { name: 'Мітки' })

    expect(within(labels).getAllByRole('listitem')).toHaveLength(3)
    expect(within(labels).getByText('bug')).toBeVisible()
    expect(within(labels).getByText('design')).toBeVisible()
    expect(within(labels).getByText('+1')).toBeVisible()
    expect(card.getByRole('tooltip', { hidden: true })).toHaveTextContent(
      'bug, design, docs',
    )
  })

  test('shows no tooltip when every label is visible', async () => {
    const { card } = await renderCard({
      ...FOOTER_TASK,
      labelIds: [BUG_LABEL.id, DOCS_LABEL.id],
    })

    await card.findByRole('list', { name: 'Мітки' })

    expect(card.queryByRole('tooltip', { hidden: true })).toBeNull()
  })

  test('names the labels that did not fit for assistive technology', async () => {
    const { card } = await renderCard({
      ...FOOTER_TASK,
      labelIds: [BUG_LABEL.id, DESIGN_LABEL.id, DOCS_LABEL.id],
    })

    const labels = await card.findByRole('list', { name: 'Мітки' })

    expect(within(labels).getByText('docs')).toBeInTheDocument()
  })

  test('shows no labels line for a task without labels', async () => {
    const { card } = await renderCard(FOOTER_TASK)

    expect(card.queryByRole('list', { name: 'Мітки' })).toBeNull()
  })

  test('skips a label that is not in the list of the project', async () => {
    const { card } = await renderCard({
      ...FOOTER_TASK,
      labelIds: ['c0000000-0000-4000-8000-0000000000ff', BUG_LABEL.id],
    })

    const labels = await card.findByRole('list', { name: 'Мітки' })

    expect(within(labels).getAllByRole('listitem')).toHaveLength(1)
    expect(within(labels).getByText('bug')).toBeVisible()
  })

  test('shows no labels while the label list is empty', async () => {
    const { card } = await renderCard(
      { ...FOOTER_TASK, labelIds: [BUG_LABEL.id] },
      [],
      [],
    )

    expect(card.queryByRole('list', { name: 'Мітки' })).toBeNull()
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

  test('does not prefetch the dialog of a card hovered during a drag', async () => {
    const { fetchMock, link } = await renderCard(FOOTER_TASK, [CONTACT_TASK])

    const other = screen.getByRole('link', { name: CONTACT_TASK.title })

    link.focus()
    fireEvent.keyDown(link, { key: ' ', code: 'Space' })

    await waitFor(() =>
      expect(link.closest('li')).toHaveAttribute('data-dragging', 'true'),
    )

    fireEvent.pointerEnter(other, { pointerType: 'mouse' })

    await new Promise((resolve) => setTimeout(resolve, 300))

    expect(countRequests(fetchMock, `${TASKS_PATH}/2/feed`)).toBe(0)
  })
})
