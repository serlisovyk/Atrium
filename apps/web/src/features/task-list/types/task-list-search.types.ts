import type { SortDirection, TaskSort } from '@atrium/shared'
import type { PROJECT_VIEW } from '@shared/constants'
import type { SEARCH_VIEWS } from '../constants'

export type ProjectView = (typeof PROJECT_VIEW)[keyof typeof PROJECT_VIEW]

export type TaskListFilterField =
  'statusId' | 'assignee' | 'labelId' | 'priority' | 'deadline' | 'sprint'

export interface TaskListSearch {
  view?: (typeof SEARCH_VIEWS)[number]
  statusId?: string
  assignee?: string
  labelId?: string
  priority?: string
  deadline?: string
  sprint?: string
  from?: string
  to?: string
  search?: string
  sort?: TaskSort
  direction?: SortDirection
  page?: number
}
