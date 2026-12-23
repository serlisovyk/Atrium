import type { z } from 'zod'
import type { WorkspaceEvent } from '@atrium/shared'
import type { IconLink } from '@modules/platform/files/icons'
import type { WorkspaceRow } from '@modules/workspaces/access'
import type { MembershipWithdrawal } from '@modules/workspaces/members'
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

export interface RemovedWorkspace {
  id: string
  name: string
  slug: string
}

export interface WorkspacesDeparture {
  deleted: WorkspaceDeletedPayload[]
  withdrawals: MembershipWithdrawal[]
}

export interface WorkspaceDeletedPayload {
  workspaceId: string
  userIds: string[]
  projectIds: string[]
}

export interface WorkspaceUpdatedPayload {
  workspaceId: string
  workspace: WorkspaceEvent['workspace']
}

export interface WorkspaceViewRow extends WorkspaceRow, IconLink {}
