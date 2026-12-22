import type { z } from 'zod'
import type {
  createWorkspaceToolSchema,
  updateWorkspaceToolSchema,
  workspaceAuditToolSchema,
  workspaceToolSchema,
} from './workspaces.schema'

export type WorkspaceToolInput = z.infer<typeof workspaceToolSchema>

export type CreateWorkspaceToolInput = z.infer<typeof createWorkspaceToolSchema>

export type UpdateWorkspaceToolInput = z.infer<typeof updateWorkspaceToolSchema>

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
