import type { z } from 'zod'
import type { trashedTaskSchema, trashResponseSchema } from '@/tasks/schemas'

export type TrashedTask = z.infer<typeof trashedTaskSchema>

export type TrashResponse = z.infer<typeof trashResponseSchema>
