import { WORKSPACE_ROLE } from '@atrium/shared'

export const DEFAULT_SLUG = 'workspace'

export const FIRST_SLUG_ATTEMPT = 1

export const MAX_SLUG_ATTEMPTS = 100

export const SLUG_TAKEN_MESSAGE = 'Slug is already taken'

export const WORKSPACE_SELECT = {
  id: true,
  name: true,
  slug: true,
  createdAt: true,
} as const

export const WORKSPACE_EDITOR_ROLES = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
] as const

export const WORKSPACE_ROLES_KEY = 'workspaceRoles'

export const WORKSPACE_NOT_FOUND_MESSAGE = 'Workspace not found'

export const WORKSPACE_FORBIDDEN_MESSAGE = 'Your role does not allow this'

export const MEMBER_NOT_FOUND_MESSAGE = 'Member not found'

export const OWNER_TRANSFER_TO_SELF_MESSAGE =
  'The owner cannot transfer the workspace to themselves'

export const WORKSPACE_NAME_MISMATCH_MESSAGE =
  'The name does not match the workspace'
