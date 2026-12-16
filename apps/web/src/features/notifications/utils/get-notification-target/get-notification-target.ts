import type { Notification } from '@atrium/shared'
import type { NotificationTarget } from '../../types'

export function getNotificationTarget(
  notification: Notification,
): NotificationTarget | undefined {
  const { workspace, project, task } = notification

  if (!workspace) return

  const { slug } = workspace

  if (task) return { kind: 'task', slug, key: task.projectKey, number: task.number }

  if (project) return { kind: 'project', slug, key: project.key }

  return { kind: 'workspace', slug }
}
