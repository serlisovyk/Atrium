import type { Status, Task } from '@atrium/shared'
import { REGULAR_MEMBER } from '@features/members/testing'

export const BACKLOG_STATUS: Status = {
  id: 'a0000000-0000-4000-8000-000000000001',
  name: 'Backlog',
  color: 'gray',
  category: 'backlog',
}

export const TODO_STATUS: Status = {
  id: 'a0000000-0000-4000-8000-000000000002',
  name: 'To do',
  color: 'blue',
  category: 'unstarted',
}

export const IN_PROGRESS_STATUS: Status = {
  id: 'a0000000-0000-4000-8000-000000000003',
  name: 'In progress',
  color: 'yellow',
  category: 'started',
}

export const DONE_STATUS: Status = {
  id: 'a0000000-0000-4000-8000-000000000004',
  name: 'Done',
  color: 'green',
  category: 'done',
}

export const STATUSES: readonly Status[] = [
  BACKLOG_STATUS,
  TODO_STATUS,
  IN_PROGRESS_STATUS,
  DONE_STATUS,
]

const TASK: Task = {
  id: 'b0000000-0000-4000-8000-000000000001',
  number: 1,
  key: 'WEB-1',
  title: 'Draw the footer',
  description: '',
  statusId: TODO_STATUS.id,
  assigneeId: REGULAR_MEMBER.userId,
  creatorId: REGULAR_MEMBER.userId,
  dueDate: '2026-12-31',
  estimateMinutes: 90,
  spentMinutes: 0,
  spentWithSubtasksMinutes: 0,
  priority: 'high',
  points: null,
  sprintId: null,
  parentId: null,
  parentKey: null,
  isBlocked: false,
  attachmentCount: 0,
  subtaskProgress: { done: 0, total: 0 },
  labelIds: [],
  closedAt: null,
  createdAt: '2026-12-08T10:00:00.000Z',
  updatedAt: '2026-12-08T10:00:00.000Z',
}

export const FOOTER_TASK: Task = TASK

export const CONTACT_TASK: Task = {
  ...TASK,
  id: 'b0000000-0000-4000-8000-000000000002',
  number: 2,
  key: 'WEB-2',
  title: 'Write the contact page',
  assigneeId: null,
  dueDate: null,
  estimateMinutes: null,
  priority: 'none',
}

export const MENU_TASK: Task = {
  ...TASK,
  id: 'b0000000-0000-4000-8000-000000000003',
  number: 3,
  key: 'WEB-3',
  title: 'Fix the menu',
  statusId: IN_PROGRESS_STATUS.id,
  priority: 'urgent',
}

export const IDEA_TASK: Task = {
  ...CONTACT_TASK,
  id: 'b0000000-0000-4000-8000-000000000004',
  number: 4,
  key: 'WEB-4',
  title: 'An old idea',
  statusId: BACKLOG_STATUS.id,
}

export const SUBTASK: Task = {
  ...CONTACT_TASK,
  id: 'b0000000-0000-4000-8000-000000000005',
  number: 5,
  key: 'WEB-5',
  title: 'Sketch the links',
  statusId: TODO_STATUS.id,
  parentId: FOOTER_TASK.id,
  parentKey: FOOTER_TASK.key,
}

export const DONE_SUBTASK: Task = {
  ...SUBTASK,
  id: 'b0000000-0000-4000-8000-000000000006',
  number: 6,
  key: 'WEB-6',
  title: 'Pick the colors',
  statusId: DONE_STATUS.id,
}

export const TASKS: readonly Task[] = [
  FOOTER_TASK,
  CONTACT_TASK,
  MENU_TASK,
  IDEA_TASK,
]
