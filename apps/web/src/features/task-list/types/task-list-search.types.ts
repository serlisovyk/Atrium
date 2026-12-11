import type { SortDirection, TaskSort } from '@atrium/shared'
import type { PROJECT_VIEW } from '../constants'

export type ProjectView = (typeof PROJECT_VIEW)[keyof typeof PROJECT_VIEW]

export type TaskListFilterField =
  'statusId' | 'assignee' | 'labelId' | 'priority' | 'deadline' | 'sprint'

export interface TaskListSearch {
  view?: typeof PROJECT_VIEW.LIST
  statusId?: string
  assignee?: string
  labelId?: string
  priority?: string
  deadline?: string
  sprint?: string
  search?: string
  sort?: TaskSort
  direction?: SortDirection
  page?: number
}
