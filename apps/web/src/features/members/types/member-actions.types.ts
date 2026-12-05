import type { Member, MemberRole, WorkspaceRole } from '@atrium/shared'

export interface MemberActionsProps {
  member: Member
  actorRole: WorkspaceRole
  onChangeRole: (userId: string, role: MemberRole) => void
  onRemove: (userId: string) => void
}
