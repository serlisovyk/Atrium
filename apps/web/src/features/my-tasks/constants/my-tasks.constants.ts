import { STATUS_CATEGORY } from '@atrium/shared'
import type { MyTaskGroupDefinition } from '../types'

export const MY_TASK_GROUPS: readonly MyTaskGroupDefinition[] = [
  {
    id: 'started',
    categories: [STATUS_CATEGORY.STARTED],
    labelKey: 'myTasks.groups.started',
  },
  {
    id: 'unstarted',
    categories: [STATUS_CATEGORY.UNSTARTED],
    labelKey: 'myTasks.groups.unstarted',
  },
  {
    id: 'backlog',
    categories: [STATUS_CATEGORY.BACKLOG],
    labelKey: 'myTasks.groups.backlog',
  },
  {
    id: 'closed',
    categories: [STATUS_CATEGORY.DONE, STATUS_CATEGORY.CANCELED],
    labelKey: 'myTasks.groups.closed',
  },
]

export const MY_TASKS_SKELETON_ROWS = 6
