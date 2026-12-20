import type { z } from 'zod'
import type {
  joinProjectRoomRequestSchema,
  joinWorkspaceRoomRequestSchema,
} from '@/realtime/schemas'

export type JoinWorkspaceRoomRequest = z.infer<typeof joinWorkspaceRoomRequestSchema>

export type JoinProjectRoomRequest = z.infer<typeof joinProjectRoomRequestSchema>
