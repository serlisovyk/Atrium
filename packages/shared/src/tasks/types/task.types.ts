import type { z } from 'zod'
import type {
  createTaskRequestSchema,
  moveTaskRequestSchema,
  taskPrioritySchema,
  taskResponseSchema,
  taskSchema,
  tasksResponseSchema,
  taskWithSavedSchema,
  taskWithWatchSchema,
  updateTaskRequestSchema,
} from '@/tasks/schemas'

export type TaskPriority = z.infer<typeof taskPrioritySchema>

export type Task = z.infer<typeof taskSchema>

export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>

export type MoveTaskRequest = z.infer<typeof moveTaskRequestSchema>

export type UpdateTaskRequest = z.infer<typeof updateTaskRequestSchema>

export type TaskResponse = z.infer<typeof taskResponseSchema>

export type TasksResponse = z.infer<typeof tasksResponseSchema>

export type TaskWithSaved = z.infer<typeof taskWithSavedSchema>

export type TaskWithWatch = z.infer<typeof taskWithWatchSchema>
