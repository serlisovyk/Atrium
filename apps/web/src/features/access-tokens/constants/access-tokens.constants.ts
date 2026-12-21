import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'

export const ACCESS_TOKENS_FIRST_PAGE = 1

export const ACCESS_TOKENS_PAGE_SIZE = 50

export const MCP_PATH = '/mcp'

export const MCP_SERVER_NAME = 'atrium'

export const TOKEN_PLACEHOLDER = 'atr_…'

export const END_OF_DAY_TIME = 'T23:59:59.999'

export const ACCESS_TOKEN_EXPIRY = {
  NONE: 'none',
  DAYS_30: 'days30',
  DAYS_90: 'days90',
  CUSTOM: 'custom',
} as const

export const EXPIRY_PRESET_DAYS = {
  [ACCESS_TOKEN_EXPIRY.DAYS_30]: 30,
  [ACCESS_TOKEN_EXPIRY.DAYS_90]: 90,
} as const

export const ACCESS_TOKEN_STATUS = {
  ACTIVE: 'active',
  EXPIRED: 'expired',
  REVOKED: 'revoked',
} as const

export const ACCESS_TOKEN_AREAS = [
  {
    value: 'account',
    read: ACCESS_TOKEN_SCOPE.ACCOUNT_READ,
    write: ACCESS_TOKEN_SCOPE.ACCOUNT_WRITE,
  },
  {
    value: 'workspaces',
    read: ACCESS_TOKEN_SCOPE.WORKSPACES_READ,
    write: ACCESS_TOKEN_SCOPE.WORKSPACES_WRITE,
  },
  {
    value: 'members',
    read: ACCESS_TOKEN_SCOPE.MEMBERS_READ,
    write: ACCESS_TOKEN_SCOPE.MEMBERS_WRITE,
  },
  {
    value: 'projects',
    read: ACCESS_TOKEN_SCOPE.PROJECTS_READ,
    write: ACCESS_TOKEN_SCOPE.PROJECTS_WRITE,
  },
  {
    value: 'tasks',
    read: ACCESS_TOKEN_SCOPE.TASKS_READ,
    write: ACCESS_TOKEN_SCOPE.TASKS_WRITE,
  },
] as const
