import { describe, expect, test } from 'vitest'
import { i18n } from '@shared/i18n'
import { FEED_GRACE, IN_PROGRESS_STATUS, TODO_STATUS } from '../../testing'
import type { TaskFeedEvent } from '../../types'
import { getFeedEventText } from './get-feed-event-text'

const BASE = {
  kind: 'event',
  id: 'd0000000-0000-4000-8000-000000000010',
  createdAt: '2026-12-09T08:00:00.000Z',
  actor: FEED_GRACE,
} as const

const PARENT_ID = 'b0000000-0000-4000-8000-000000000001'

const BUG = {
  id: 'c0000000-0000-4000-8000-000000000001',
  name: 'Bug',
  color: 'red',
} as const

const UI = {
  id: 'c0000000-0000-4000-8000-000000000002',
  name: 'UI',
  color: 'blue',
} as const

const SPRINT = { id: 'd0000000-0000-4000-8000-000000000002', name: 'Sprint 2' }

const FIRST = { id: 'd0000000-0000-4000-8000-000000000001', name: 'Sprint 1' }

const LINUS = {
  id: '4c3f2e69-8d2a-4c3b-9f2d-2eab8c3a2d04',
  name: 'Linus',
  avatarUrl: null,
}

const ADA = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  name: 'Ada',
  avatarUrl: null,
}

function textOf(event: TaskFeedEvent, language: 'uk' | 'en' = 'uk') {
  return getFeedEventText(event, i18n.getFixedT(language), language)
}

const CASES: readonly [string, TaskFeedEvent, string][] = [
  [
    'created',
    { ...BASE, type: 'created', before: null, after: null },
    'створено задачу',
  ],
  [
    'a status change',
    {
      ...BASE,
      type: 'status_changed',
      before: { category: 'unstarted', status: TODO_STATUS },
      after: { category: 'started', status: IN_PROGRESS_STATUS },
    },
    'змінено статус: To do → In progress',
  ],
  [
    'a status change from a deleted status',
    {
      ...BASE,
      type: 'status_changed',
      before: { category: 'unstarted', status: null },
      after: { category: 'started', status: IN_PROGRESS_STATUS },
    },
    'змінено статус: Видалений статус → In progress',
  ],
  [
    'an assignee set',
    {
      ...BASE,
      type: 'assignee_changed',
      before: { assigneeId: null, assignee: null },
      after: { assigneeId: LINUS.id, assignee: LINUS },
    },
    'призначено виконавця: Linus',
  ],
  [
    'an assignee cleared',
    {
      ...BASE,
      type: 'assignee_changed',
      before: { assigneeId: LINUS.id, assignee: LINUS },
      after: { assigneeId: null, assignee: null },
    },
    'знято виконавця',
  ],
  [
    'an assignee replaced by one who is gone',
    {
      ...BASE,
      type: 'assignee_changed',
      before: { assigneeId: ADA.id, assignee: ADA },
      after: { assigneeId: LINUS.id, assignee: null },
    },
    'змінено виконавця: Ada → Видалений користувач',
  ],
  [
    'a priority',
    {
      ...BASE,
      type: 'priority_changed',
      before: { priority: 'none' },
      after: { priority: 'urgent' },
    },
    'змінено пріоритет: Без пріоритету → Терміновий',
  ],
  [
    'a due date set',
    {
      ...BASE,
      type: 'due_date_changed',
      before: { dueDate: null },
      after: { dueDate: '2026-12-31' },
    },
    'встановлено дедлайн: 31 груд. 2026 р.',
  ],
  [
    'a due date cleared',
    {
      ...BASE,
      type: 'due_date_changed',
      before: { dueDate: '2026-12-31' },
      after: { dueDate: null },
    },
    'знято дедлайн',
  ],
  [
    'a due date moved',
    {
      ...BASE,
      type: 'due_date_changed',
      before: { dueDate: '2026-12-31' },
      after: { dueDate: '2027-01-15' },
    },
    'змінено дедлайн: 31 груд. 2026 р. → 15 січ. 2027 р.',
  ],
  [
    'an estimate set',
    {
      ...BASE,
      type: 'estimate_changed',
      before: { estimateMinutes: null },
      after: { estimateMinutes: 90 },
    },
    'встановлено оцінку: 1г 30хв',
  ],
  [
    'an estimate cleared',
    {
      ...BASE,
      type: 'estimate_changed',
      before: { estimateMinutes: 90 },
      after: { estimateMinutes: null },
    },
    'знято оцінку',
  ],
  [
    'an estimate changed',
    {
      ...BASE,
      type: 'estimate_changed',
      before: { estimateMinutes: 90 },
      after: { estimateMinutes: 45 },
    },
    'змінено оцінку: 1г 30хв → 45хв',
  ],
  [
    'a parent set',
    {
      ...BASE,
      type: 'parent_changed',
      before: { parentId: null },
      after: { parentId: PARENT_ID },
    },
    'задачу зроблено підзадачею',
  ],
  [
    'a parent cleared',
    {
      ...BASE,
      type: 'parent_changed',
      before: { parentId: PARENT_ID },
      after: { parentId: null },
    },
    'задачу відокремлено від батьківської',
  ],
  [
    'a parent replaced',
    {
      ...BASE,
      type: 'parent_changed',
      before: { parentId: PARENT_ID },
      after: { parentId: LINUS.id },
    },
    'змінено батьківську задачу',
  ],
  [
    'a title',
    {
      ...BASE,
      type: 'title_changed',
      before: { title: 'Draw' },
      after: { title: 'Draw the footer' },
    },
    'змінено назву: «Draw» → «Draw the footer»',
  ],
  [
    'a description',
    { ...BASE, type: 'description_changed', before: null, after: null },
    'оновлено опис',
  ],
  [
    'a deletion',
    { ...BASE, type: 'deleted', before: null, after: null },
    'задачу видалено',
  ],
  [
    'a restore',
    { ...BASE, type: 'restored', before: null, after: null },
    'задачу відновлено',
  ],
  [
    'points set',
    {
      ...BASE,
      type: 'points_changed',
      before: { points: null },
      after: { points: 5 },
    },
    'встановлено поінти: 5',
  ],
  [
    'points cleared',
    {
      ...BASE,
      type: 'points_changed',
      before: { points: 5 },
      after: { points: null },
    },
    'знято поінти',
  ],
  [
    'points changed',
    {
      ...BASE,
      type: 'points_changed',
      before: { points: 3 },
      after: { points: 8 },
    },
    'змінено поінти: 3 → 8',
  ],
  [
    'a task moved into a sprint',
    {
      ...BASE,
      type: 'sprint_changed',
      before: { sprintId: null, sprint: null },
      after: { sprintId: SPRINT.id, sprint: SPRINT },
    },
    'задачу перенесено в спринт «Sprint 2»',
  ],
  [
    'a task moved back to the backlog',
    {
      ...BASE,
      type: 'sprint_changed',
      before: { sprintId: SPRINT.id, sprint: SPRINT },
      after: { sprintId: null, sprint: null },
    },
    'задачу повернуто до беклогу',
  ],
  [
    'a task moved between sprints',
    {
      ...BASE,
      type: 'sprint_changed',
      before: { sprintId: SPRINT.id, sprint: SPRINT },
      after: { sprintId: FIRST.id, sprint: FIRST },
    },
    'задачу перенесено зі спринту «Sprint 2» у «Sprint 1»',
  ],
  [
    'a task moved out of a deleted sprint',
    {
      ...BASE,
      type: 'sprint_changed',
      before: { sprintId: SPRINT.id, sprint: null },
      after: { sprintId: null, sprint: null },
    },
    'задачу повернуто до беклогу',
  ],
  [
    'labels added',
    {
      ...BASE,
      type: 'labels_changed',
      before: { labels: [BUG] },
      after: { labels: [BUG, UI] },
    },
    'додано мітки: UI',
  ],
  [
    'labels removed',
    {
      ...BASE,
      type: 'labels_changed',
      before: { labels: [BUG, UI] },
      after: { labels: [UI] },
    },
    'прибрано мітки: Bug',
  ],
  [
    'labels added and removed',
    {
      ...BASE,
      type: 'labels_changed',
      before: { labels: [BUG] },
      after: { labels: [UI] },
    },
    'додано мітки: UI; прибрано: Bug',
  ],
  [
    'a link added',
    {
      ...BASE,
      type: 'link_added',
      before: null,
      after: { linkType: 'blocks', group: 'blockedBy', task: null },
    },
    'додано зв’язок: заблоковано',
  ],
  [
    'a file attached',
    {
      ...BASE,
      type: 'attachment_added',
      before: null,
      after: { name: 'план.pdf' },
    },
    'додано файл «план.pdf»',
  ],
  [
    'a file removed',
    {
      ...BASE,
      type: 'attachment_removed',
      before: { name: 'план.pdf' },
      after: null,
    },
    'прибрано файл «план.pdf»',
  ],
  [
    'a link removed',
    {
      ...BASE,
      type: 'link_removed',
      before: { linkType: 'blocks', group: 'blocks', task: null },
      after: null,
    },
    'прибрано зв’язок: блокує',
  ],
  [
    'labels cleared',
    {
      ...BASE,
      type: 'labels_changed',
      before: { labels: [BUG, UI] },
      after: { labels: [] },
    },
    'прибрано мітки: Bug, UI',
  ],
]

describe('getFeedEventText', () => {
  test.each(CASES)('writes %s in Ukrainian', (_name, event, expected) => {
    expect(textOf(event)).toBe(expected)
  })

  test('writes labels in English', () => {
    const [, labels] =
      CASES.find(([name]) => name === 'labels added and removed') ?? []

    expect(labels && textOf(labels, 'en')).toBe('added labels: UI; removed: Bug')
  })

  test('writes events in English', () => {
    const [, status] = CASES[1] ?? []
    const [, priority] = CASES[6] ?? []
    const [, estimate] = CASES[12] ?? []

    expect(status && textOf(status, 'en')).toBe(
      'changed the status: To do → In progress',
    )
    expect(priority && textOf(priority, 'en')).toBe(
      'changed the priority: No priority → Urgent',
    )
    expect(estimate && textOf(estimate, 'en')).toBe(
      'changed the estimate: 1h 30m → 45m',
    )
  })

  test('writes link events in English, the group in lower case', () => {
    const [, added] = CASES.find(([name]) => name === 'a link added') ?? []
    const [, removed] = CASES.find(([name]) => name === 'a link removed') ?? []

    expect(added && textOf(added, 'en')).toBe('added a link: blocked by')
    expect(removed && textOf(removed, 'en')).toBe('removed a link: blocks')
  })
})
