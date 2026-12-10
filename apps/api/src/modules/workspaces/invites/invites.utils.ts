import {
  MANAGEABLE_ROLES,
  memberRoleSchema,
  type Invite,
  type InvitePreviewResponse,
  type WorkspaceRole,
} from '@atrium/shared'
import type { Prisma } from '@common/prisma'
import { MS_PER_DAY } from '@shared/constants'
import type {
  InviteMemberPreviewRow,
  InvitePreviewRow,
  InviteRow,
} from './invites.types'

export function canInvite(actor: WorkspaceRole, role: WorkspaceRole): boolean {
  return MANAGEABLE_ROLES[actor].includes(role)
}

export function toExpiresAt(days: number, now: Date): Date {
  return new Date(now.getTime() + days * MS_PER_DAY)
}

export function toInvite({
  id,
  role,
  expiresAt,
  maxUses,
  usedCount,
  createdAt,
  createdBy,
}: InviteRow): Invite {
  return {
    id,
    role: memberRoleSchema.parse(role),
    expiresAt: expiresAt.toISOString(),
    maxUses,
    usedCount,
    createdAt: createdAt.toISOString(),
    createdBy,
  }
}

export function toActiveInviteWhere(
  maxUsesField: Prisma.InviteFieldRefs['maxUses'],
  now: Date,
) {
  return {
    revokedAt: null,
    expiresAt: { gt: now },
    OR: [{ maxUses: null }, { usedCount: { lt: maxUsesField } }],
  } satisfies Prisma.InviteWhereInput
}

export function toInvitePreview({
  role,
  workspace,
}: InvitePreviewRow): InvitePreviewResponse {
  return { workspaceName: workspace.name, role: memberRoleSchema.parse(role) }
}

export function toMemberInvitePreview(
  invite: InviteMemberPreviewRow,
): InvitePreviewResponse {
  return { ...toInvitePreview(invite), workspaceSlug: invite.workspace.slug }
}
