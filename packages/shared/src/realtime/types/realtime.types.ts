import type { z } from 'zod'
import type {
  joinProjectRoomRequestSchema,
  joinWorkspaceRoomRequestSchema,
  roomJoinResponseSchema,
} from '@/realtime/schemas'

export type JoinWorkspaceRoomRequest = z.infer<typeof joinWorkspaceRoomRequestSchema>

export type JoinProjectRoomRequest = z.infer<typeof joinProjectRoomRequestSchema>

export type RoomJoinResponse = z.infer<typeof roomJoinResponseSchema>
