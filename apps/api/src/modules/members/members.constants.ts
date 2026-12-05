import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

export const MANAGEABLE_ROLES: Record<WorkspaceRole, readonly WorkspaceRole[]> = {
  [OWNER]: [ADMIN, MEMBER, GUEST],
  [ADMIN]: [MEMBER, GUEST],
  [MEMBER]: [],
  [GUEST]: [],
}

export const MEMBER_NOT_FOUND_MESSAGE = 'Member not found'

export const OWNER_CANNOT_LEAVE_MESSAGE = 'The owner cannot leave the workspace'

export const ME_PATH = 'me'
