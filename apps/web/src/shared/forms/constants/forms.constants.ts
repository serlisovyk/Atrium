import { toFieldErrorCode } from '@atrium/shared'

export const SERVER_ERROR_TYPE = 'server'

export const ZOD_RESOLVER_OPTIONS = { error: toFieldErrorCode }

export const FORM_ERROR_KIND = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  PROJECT_ARCHIVED: 'PROJECT_ARCHIVED',
  NOT_A_GUEST: 'NOT_A_GUEST',
  STATUS_REQUIRED: 'STATUS_REQUIRED',
  GENERAL: 'GENERAL',
} as const
