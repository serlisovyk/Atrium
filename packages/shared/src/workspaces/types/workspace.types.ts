import type { z } from 'zod'
import type {
  createWorkspaceRequestSchema,
  deleteWorkspaceRequestSchema,
  transferWorkspaceRequestSchema,
  updateWorkspaceRequestSchema,
  workspaceResponseSchema,
  workspaceRoleSchema,
  workspaceSchema,
  workspacesResponseSchema,
} from '@/workspaces/schemas'

export type WorkspaceRole = z.infer<typeof workspaceRoleSchema>

export type Workspace = z.infer<typeof workspaceSchema>

export type WorkspaceResponse = z.infer<typeof workspaceResponseSchema>

export type WorkspacesResponse = z.infer<typeof workspacesResponseSchema>

export type CreateWorkspaceRequest = z.infer<typeof createWorkspaceRequestSchema>

export type UpdateWorkspaceRequest = z.infer<typeof updateWorkspaceRequestSchema>

export type DeleteWorkspaceRequest = z.infer<typeof deleteWorkspaceRequestSchema>

export type TransferWorkspaceRequest = z.infer<typeof transferWorkspaceRequestSchema>
