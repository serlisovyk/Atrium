import { z } from 'zod'

export const joinWorkspaceRoomRequestSchema = z.object({ workspaceId: z.uuid() })

export const joinProjectRoomRequestSchema = z.object({ projectId: z.uuid() })

export const roomJoinResponseSchema = z.object({ ok: z.boolean() })
