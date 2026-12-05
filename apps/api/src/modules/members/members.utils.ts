import type { Member, WorkspaceRole } from '@atrium/shared'
import { MANAGEABLE_ROLES } from './members.constants'
import type { MemberRow } from './members.types'

export function canRemove(actor: WorkspaceRole, target: WorkspaceRole): boolean {
  return MANAGEABLE_ROLES[actor].includes(target)
}

export function canChangeRole(
  actor: WorkspaceRole,
  target: WorkspaceRole,
  role: WorkspaceRole,
): boolean {
  return canRemove(actor, target) && MANAGEABLE_ROLES[actor].includes(role)
}

export function toMember({ role, createdAt, user }: MemberRow): Member {
  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    role,
    joinedAt: createdAt.toISOString(),
  }
}
