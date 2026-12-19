import type { TaskListSearch } from '@features/task-list'

export type ProjectViewDeps = Pick<TaskListSearch, 'view' | 'sprint'>
