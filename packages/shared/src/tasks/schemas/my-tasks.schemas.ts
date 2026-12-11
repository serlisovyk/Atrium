import { z } from 'zod'
import { projectSchema } from '@/projects/schemas'
import { statusSchema } from '@/statuses/schemas'
import { taskSchema } from './task.schemas'

export const myTaskSchema = z.object({
  task: taskSchema,
  project: projectSchema.pick({ key: true, name: true }),
  status: statusSchema,
})

export const myTasksResponseSchema = z.object({ tasks: z.array(myTaskSchema) })
