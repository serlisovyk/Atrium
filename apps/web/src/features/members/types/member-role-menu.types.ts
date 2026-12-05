import type { MemberRole, WorkspaceRole } from '@atrium/shared'

export interface MemberRoleMenuProps {
  name: string
  currentRole: WorkspaceRole
  roles: readonly MemberRole[]
  onSelect: (role: MemberRole) => void
}
