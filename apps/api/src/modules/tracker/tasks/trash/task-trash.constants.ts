import { WORKSPACE_ROLE } from '@atrium/shared'

export const TASK_TRASH_PURGE_ROLES = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
] as const
