export const ACCESS_TOKEN_SCOPE = {
  ACCOUNT_READ: 'account:read',
  ACCOUNT_WRITE: 'account:write',
  WORKSPACES_READ: 'workspaces:read',
  WORKSPACES_WRITE: 'workspaces:write',
  MEMBERS_READ: 'members:read',
  MEMBERS_WRITE: 'members:write',
  PROJECTS_READ: 'projects:read',
  PROJECTS_WRITE: 'projects:write',
  TASKS_READ: 'tasks:read',
  TASKS_WRITE: 'tasks:write',
} as const

export const ACCESS_TOKEN_PREFIX = 'atr_'

export const ACCESS_TOKEN_NAME_MIN_LENGTH = 1

export const ACCESS_TOKEN_NAME_MAX_LENGTH = 100
