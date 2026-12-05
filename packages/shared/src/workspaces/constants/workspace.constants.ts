export const WORKSPACE_ROLE = {
  OWNER: 'owner',
  ADMIN: 'admin',
  MEMBER: 'member',
  GUEST: 'guest',
} as const

export const WORKSPACE_NAME_MIN_LENGTH = 1

export const WORKSPACE_NAME_MAX_LENGTH = 100

export const SLUG_MIN_LENGTH = 3

export const SLUG_MAX_LENGTH = 48

export const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/
