export const AUDIT_EVENT_TYPE = {
  PASSWORD_CHANGED: 'password_changed',
  LOGGED_OUT_EVERYWHERE: 'logged_out_everywhere',
  RESET_LINK_CREATED: 'reset_link_created',
  PASSWORD_RESET: 'password_reset',
  ACCOUNT_BANNED: 'account_banned',
  ACCOUNT_UNBANNED: 'account_unbanned',
} as const

export const AUDIT_EVENTS_PAGE_MAX = 10_000

export const AUDIT_EVENTS_PAGE_SIZE_DEFAULT = 20

export const AUDIT_EVENTS_PAGE_SIZE_MAX = 100
