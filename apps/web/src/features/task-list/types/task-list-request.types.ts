import type { TaskListSearch } from './task-list-search.types'

export interface TaskListRequest extends Omit<TaskListSearch, 'view' | 'page'> {
  page: number
  today: string
}
