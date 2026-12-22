import type { z } from 'zod'
import type {
  workspaceAuditToolSchema,
  workspaceToolSchema,
} from './workspaces.schema'

export type WorkspaceToolInput = z.infer<typeof workspaceToolSchema>

export type WorkspaceAuditToolInput = z.infer<typeof workspaceAuditToolSchema>

export interface NewWorkspace {
  name: string
  slug: string
}

export interface WorkspaceDeletedPayload {
  workspaceId: string
  userIds: string[]
  projectIds: string[]
}
