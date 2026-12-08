import type { z } from 'zod'
import type {
  taskEventChangeSchema,
  taskEventSchema,
  taskEventTypeSchema,
} from '@/tasks/schemas'

export type TaskEventType = z.infer<typeof taskEventTypeSchema>

export type TaskEventChange = z.infer<typeof taskEventChangeSchema>

export type TaskEvent = z.infer<typeof taskEventSchema>
