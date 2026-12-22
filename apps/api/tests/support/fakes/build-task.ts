import type { Task } from '@atrium/shared'

const STAMP = '2026-12-21T10:00:00.000Z'

export function buildTask(change: Partial<Task> = {}): Task {
  return {
    id: 'task',
    number: 1,
    key: 'WEB-1',
    title: 'Task',
    description: '',
    statusId: 'status',
    assigneeId: null,
    creatorId: 'creator',
    dueDate: null,
    estimateMinutes: null,
    spentMinutes: 0,
    spentWithSubtasksMinutes: 0,
    priority: 'medium',
    points: null,
    sprintId: null,
    parentId: null,
    parentKey: null,
    subtaskProgress: { done: 0, total: 0 },
    isBlocked: false,
    attachmentCount: 0,
    labelIds: [],
    closedAt: null,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...change,
  }
}
