import type { TaskComment } from '@atrium/shared'

export function buildTaskComment(change: Partial<TaskComment> = {}): TaskComment {
  return {
    id: 'comment',
    taskId: 'task',
    authorId: 'author',
    body: '',
    createdAt: '2026-12-21T10:00:00.000Z',
    editedAt: null,
    ...change,
  }
}
