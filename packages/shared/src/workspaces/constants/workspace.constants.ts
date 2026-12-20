import type { WorkspaceRole } from '@/workspaces/types'

export const WORKSPACE_ROLE = {
  OWNER: 'owner',
  ADMIN: 'admin',
  MEMBER: 'member',
  GUEST: 'guest',
} as const

export const MEMBER_ROLES = [
  WORKSPACE_ROLE.ADMIN,
  WORKSPACE_ROLE.MEMBER,
  WORKSPACE_ROLE.GUEST,
] as const

export const WORKSPACE_NAME_MIN_LENGTH = 1

export const WORKSPACE_NAME_MAX_LENGTH = 100

export const MANAGEABLE_ROLES: Record<WorkspaceRole, readonly WorkspaceRole[]> = {
  [WORKSPACE_ROLE.OWNER]: [
    WORKSPACE_ROLE.ADMIN,
    WORKSPACE_ROLE.MEMBER,
    WORKSPACE_ROLE.GUEST,
  ],
  [WORKSPACE_ROLE.ADMIN]: [WORKSPACE_ROLE.MEMBER, WORKSPACE_ROLE.GUEST],
  [WORKSPACE_ROLE.MEMBER]: [],
  [WORKSPACE_ROLE.GUEST]: [],
}

export const WORKSPACE_MEMBERS_MAX = 200
