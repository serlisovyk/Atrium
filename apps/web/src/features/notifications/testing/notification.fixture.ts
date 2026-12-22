import type { Notification } from '@atrium/shared'
import { PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'

type NotificationActor = NonNullable<Notification['actor']>

const FIRST_NOTIFICATION_TIME = Date.parse('2026-12-16T12:00:00.000Z')

const MINUTE = 60_000

const OLENA: NotificationActor = {
  id: '2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02',
  name: 'Олена',
  avatarUrl: null,
}

const NOTIFICATION_TASK: NonNullable<Notification['task']> = {
  id: '6c1f5e0a-3b7d-4c2e-8a91-4d0e7f2b9c03',
  number: 12,
  title: 'Fix the login',
  projectKey: PROJECT.key,
}

export function buildNotification(
  position: number,
  overrides: Partial<Notification> = {},
): Notification {
  return {
    id: `0195d6c0-0000-7000-8000-${String(position).padStart(12, '0')}`,
    type: 'task_assigned',
    createdAt: new Date(FIRST_NOTIFICATION_TIME - position * MINUTE).toISOString(),
    readAt: null,
    actor: OLENA,
    workspace: {
      id: WORKSPACE.id,
      slug: WORKSPACE.slug,
      name: WORKSPACE.name,
    },
    project: { id: PROJECT.id, key: PROJECT.key, name: PROJECT.name },
    task: NOTIFICATION_TASK,
    data: {},
    ...overrides,
  }
}
