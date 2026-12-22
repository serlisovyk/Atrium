import {
  MANAGEABLE_ROLES,
  memberRoleSchema,
  type Invite,
  type InvitePreviewResponse,
  type WorkspaceRole,
} from '@atrium/shared'
import type { ToAvatarUrl } from '@modules/platform/files/avatars'
import type { Prisma } from '@common/prisma'
import { MS_PER_DAY } from '@shared/constants'
import { INVITE_PAGE_PATH } from './invites.constants'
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

export function toInviteUrl(webUrl: string, token: string): string {
  return `${webUrl}${INVITE_PAGE_PATH}/${encodeURIComponent(token)}`
}

export function toInvite(row: InviteRow, toAvatarUrl: ToAvatarUrl): Invite {
  const { id, role, expiresAt, maxUses, usedCount, createdAt, createdBy } = row

  return {
    id,
    role: memberRoleSchema.parse(role),
    expiresAt: expiresAt.toISOString(),
    maxUses,
    usedCount,
    createdAt: createdAt.toISOString(),
    createdBy: {
      id: createdBy.id,
      name: createdBy.name,
      avatarUrl: toAvatarUrl(createdBy.avatarFile),
    },
  }
}

export function toActiveInviteWhere(
  maxUsesField: Prisma.InviteFieldRefs['maxUses'],
  now: Date,
): Prisma.InviteWhereInput {
  return {
    revokedAt: null,
    expiresAt: { gt: now },
    OR: [{ maxUses: null }, { usedCount: { lt: maxUsesField } }],
  }
}

export function toActiveOfWorkspaceInviteWhere(
  maxUsesField: Prisma.InviteFieldRefs['maxUses'],
  workspaceId: string,
  now: Date,
): Prisma.InviteWhereInput {
  return { workspaceId, ...toActiveInviteWhere(maxUsesField, now) }
}

export function toInvitePreview(row: InvitePreviewRow): InvitePreviewResponse {
  const { role, workspace } = row

  return { workspaceName: workspace.name, role: memberRoleSchema.parse(role) }
}

export function toMemberInvitePreview(
  invite: InviteMemberPreviewRow,
): InvitePreviewResponse {
  return { ...toInvitePreview(invite), workspaceSlug: invite.workspace.slug }
}
