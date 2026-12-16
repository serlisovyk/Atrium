import type { NotificationProjectTarget } from './notification-project-target.types'
import type { NotificationTaskTarget } from './notification-task-target.types'
import type { NotificationWorkspaceTarget } from './notification-workspace-target.types'

export type NotificationTarget =
  NotificationTaskTarget | NotificationProjectTarget | NotificationWorkspaceTarget
