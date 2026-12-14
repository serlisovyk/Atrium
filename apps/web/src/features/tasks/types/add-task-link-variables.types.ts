import type { TaskLink, TaskLinkGroup } from '@atrium/shared'

export interface AddTaskLinkVariables {
  group: TaskLinkGroup
  targetKey: string
  preview: TaskLink | undefined
}
