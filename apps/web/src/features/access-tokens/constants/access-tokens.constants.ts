import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'
import { normalizeScopes } from '../utils/normalize-scopes'
import type { AccessTokenFormValues } from '../types'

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
    label: 'accessTokens.options.account',
    read: ACCESS_TOKEN_SCOPE.ACCOUNT_READ,
    write: ACCESS_TOKEN_SCOPE.ACCOUNT_WRITE,
  },
  {
    value: 'workspaces',
    label: 'accessTokens.options.workspaces',
    read: ACCESS_TOKEN_SCOPE.WORKSPACES_READ,
    write: ACCESS_TOKEN_SCOPE.WORKSPACES_WRITE,
  },
  {
    value: 'members',
    label: 'accessTokens.options.members',
    read: ACCESS_TOKEN_SCOPE.MEMBERS_READ,
    write: ACCESS_TOKEN_SCOPE.MEMBERS_WRITE,
  },
  {
    value: 'projects',
    label: 'accessTokens.options.projects',
    read: ACCESS_TOKEN_SCOPE.PROJECTS_READ,
    write: ACCESS_TOKEN_SCOPE.PROJECTS_WRITE,
  },
  {
    value: 'tasks',
    label: 'accessTokens.options.tasks',
    read: ACCESS_TOKEN_SCOPE.TASKS_READ,
    write: ACCESS_TOKEN_SCOPE.TASKS_WRITE,
  },
] as const

export const ACCESS_TOKEN_SCOPE_LABEL_KEYS = {
  [ACCESS_TOKEN_SCOPE.ACCOUNT_READ]: 'accessTokens.scopes.accountRead',
  [ACCESS_TOKEN_SCOPE.ACCOUNT_WRITE]: 'accessTokens.scopes.accountWrite',
  [ACCESS_TOKEN_SCOPE.WORKSPACES_READ]: 'accessTokens.scopes.workspacesRead',
  [ACCESS_TOKEN_SCOPE.WORKSPACES_WRITE]: 'accessTokens.scopes.workspacesWrite',
  [ACCESS_TOKEN_SCOPE.MEMBERS_READ]: 'accessTokens.scopes.membersRead',
  [ACCESS_TOKEN_SCOPE.MEMBERS_WRITE]: 'accessTokens.scopes.membersWrite',
  [ACCESS_TOKEN_SCOPE.PROJECTS_READ]: 'accessTokens.scopes.projectsRead',
  [ACCESS_TOKEN_SCOPE.PROJECTS_WRITE]: 'accessTokens.scopes.projectsWrite',
  [ACCESS_TOKEN_SCOPE.TASKS_READ]: 'accessTokens.scopes.tasksRead',
  [ACCESS_TOKEN_SCOPE.TASKS_WRITE]: 'accessTokens.scopes.tasksWrite',
} as const

export const ACCESS_TOKEN_DEFAULT_VALUES: AccessTokenFormValues = {
  name: '',
  scopes: [],
  expiry: ACCESS_TOKEN_EXPIRY.NONE,
  expiresOn: '',
}

export const ACCESS_TOKEN_FORM_FIELDS: readonly FormFieldConfig<AccessTokenFormValues>[] =
  [
    {
      name: 'name',
      type: 'text',
      label: 'accessTokens.fields.name',
      autoComplete: 'off',
      autoFocus: true,
    },
    {
      name: 'scopes',
      type: 'checkboxGrid',
      label: 'accessTokens.fields.scopes',
      options: ACCESS_TOKEN_AREAS.map(({ value, label }) => ({ value, label })),
      columns: [
        { value: 'read', label: 'accessTokens.options.read' },
        { value: 'write', label: 'accessTokens.options.write' },
      ],
      normalize: (value) => (Array.isArray(value) ? normalizeScopes(value) : value),
    },
    {
      name: 'expiry',
      type: 'select',
      label: 'accessTokens.fields.expiry',
      options: [
        {
          value: ACCESS_TOKEN_EXPIRY.NONE,
          label: 'accessTokens.options.expiryNone',
        },
        {
          value: ACCESS_TOKEN_EXPIRY.DAYS_30,
          label: 'accessTokens.options.expiryDays30',
        },
        {
          value: ACCESS_TOKEN_EXPIRY.DAYS_90,
          label: 'accessTokens.options.expiryDays90',
        },
        {
          value: ACCESS_TOKEN_EXPIRY.CUSTOM,
          label: 'accessTokens.options.expiryCustom',
        },
      ],
    },
    {
      name: 'expiresOn',
      type: 'date',
      label: 'accessTokens.fields.expiresOn',
      visibleWhen: { name: 'expiry', value: ACCESS_TOKEN_EXPIRY.CUSTOM },
    },
  ]
