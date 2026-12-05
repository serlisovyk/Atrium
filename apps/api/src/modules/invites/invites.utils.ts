import {
  MANAGEABLE_ROLES,
  memberRoleSchema,
  type Invite,
  type WorkspaceRole,
} from '@atrium/shared'
import { MS_PER_DAY } from '@shared/constants'
import type { InviteRow } from './invites.types'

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
