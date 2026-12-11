import type { z } from 'zod'
import type {
  boardQuerySchema,
  sortDirectionSchema,
  taskDeadlineFilterSchema,
  taskSortSchema,
  tasksQuerySchema,
} from '@/tasks/schemas'

export type TaskSort = z.infer<typeof taskSortSchema>

export type SortDirection = z.infer<typeof sortDirectionSchema>

export type TaskDeadlineFilter = z.infer<typeof taskDeadlineFilterSchema>

export type BoardQuery = z.infer<typeof boardQuerySchema>

export type TasksQuery = z.infer<typeof tasksQuerySchema>
