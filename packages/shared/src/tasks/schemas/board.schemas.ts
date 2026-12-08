import { z } from 'zod'
import { statusSchema } from '@/statuses/schemas'
import { taskSchema } from './task.schemas'

export const boardResponseSchema = z.object({
  statuses: z.array(statusSchema),
  tasks: z.array(taskSchema),
})
