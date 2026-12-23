export const AUDIT_EVENT_TYPE = {
  PASSWORD_CHANGED: 'password_changed',
  LOGGED_OUT_EVERYWHERE: 'logged_out_everywhere',
  RESET_LINK_CREATED: 'reset_link_created',
  PASSWORD_RESET: 'password_reset',
  ACCOUNT_BANNED: 'account_banned',
  ACCOUNT_UNBANNED: 'account_unbanned',
  WORKSPACE_CREATED: 'workspace_created',
  WORKSPACE_RENAMED: 'workspace_renamed',
  WORKSPACE_SLUG_CHANGED: 'workspace_slug_changed',
  WORKSPACE_DELETED: 'workspace_deleted',
  OWNERSHIP_TRANSFERRED: 'ownership_transferred',
  INVITE_CREATED: 'invite_created',
  INVITE_REVOKED: 'invite_revoked',
  INVITE_USED: 'invite_used',
  MEMBER_ROLE_CHANGED: 'member_role_changed',
  MEMBER_REMOVED: 'member_removed',
  MEMBER_LEFT: 'member_left',
  PROJECT_CREATED: 'project_created',
  PROJECT_GUEST_ADDED: 'project_guest_added',
  PROJECT_GUEST_REMOVED: 'project_guest_removed',
  PROJECT_RENAMED: 'project_renamed',
  PROJECT_ARCHIVED: 'project_archived',
  PROJECT_RESTORED: 'project_restored',
  PROJECT_DELETED: 'project_deleted',
  JOB_RUN_REQUESTED: 'job_run_requested',
  ACCESS_TOKEN_CREATED: 'access_token_created',
  ACCESS_TOKEN_REVOKED: 'access_token_revoked',
  ACCOUNT_DELETED: 'account_deleted',
} as const

export const AUDIT_EVENTS_PAGE_SIZE_DEFAULT = 20

export const AUDIT_SEARCH_MAX_LENGTH = 100

export const AUDIT_FILTER_VALUES_MAX = 50

export const AUDIT_FILTER_VALUE_SEPARATOR = ','

export const AUDIT_DATES_ORDER_ISSUE = { path: ['to'] }
