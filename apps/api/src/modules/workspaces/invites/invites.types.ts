import type { z } from 'zod'
import type { WorkspaceRole } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  createInviteToolSchema,
  listInvitesToolSchema,
  revokeInviteToolSchema,
} from './invites.schema'
import type {
  INVITE_LINK_SELECT,
  INVITE_MEMBER_PREVIEW_SELECT,
  INVITE_PREVIEW_SELECT,
  INVITE_SELECT,
} from './invites.constants'

export type InviteRow = Prisma.InviteGetPayload<SelectQuery<typeof INVITE_SELECT>>

export type InvitePreviewRow = Prisma.InviteGetPayload<
  SelectQuery<typeof INVITE_PREVIEW_SELECT>
>

export type InviteMemberPreviewRow = Prisma.InviteGetPayload<
  SelectQuery<typeof INVITE_MEMBER_PREVIEW_SELECT>
>

export type InviteLinkRow = Prisma.InviteGetPayload<
  SelectQuery<typeof INVITE_LINK_SELECT>
>

export interface InviteAcceptedPayload {
  inviteId: string
  workspaceId: string
  userId: string
  role: WorkspaceRole
}

export interface NewInvite {
  workspaceId: string
  createdById: string
  tokenHash: string
  role: WorkspaceRole
  maxUses: number | null
  expiresAt: Date
}

export type ListInvitesToolInput = z.infer<typeof listInvitesToolSchema>

export type CreateInviteToolInput = z.infer<typeof createInviteToolSchema>

export type RevokeInviteToolInput = z.infer<typeof revokeInviteToolSchema>
