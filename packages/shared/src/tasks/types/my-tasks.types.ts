import type { z } from 'zod'
import type { myTaskSchema, myTasksResponseSchema } from '@/tasks/schemas'

export type MyTask = z.infer<typeof myTaskSchema>

export type MyTasksResponse = z.infer<typeof myTasksResponseSchema>
