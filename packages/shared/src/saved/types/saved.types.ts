import type { z } from 'zod'
import type {
  savedItemSchema,
  savedKindSchema,
  savedProjectItemSchema,
  savedProjectParamsSchema,
  savedQuerySchema,
  savedResponseSchema,
  savedTaskItemSchema,
  savedTaskParamsSchema,
} from '@/saved/schemas'

export type SavedKind = z.infer<typeof savedKindSchema>

export type SavedQuery = z.infer<typeof savedQuerySchema>

export type SavedTaskParams = z.infer<typeof savedTaskParamsSchema>

export type SavedProjectParams = z.infer<typeof savedProjectParamsSchema>

export type SavedTaskItem = z.infer<typeof savedTaskItemSchema>

export type SavedProjectItem = z.infer<typeof savedProjectItemSchema>

export type SavedItem = z.infer<typeof savedItemSchema>

export type SavedResponse = z.infer<typeof savedResponseSchema>
