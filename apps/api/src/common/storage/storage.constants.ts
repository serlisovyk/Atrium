export const TEMPORARY_KEY_PREFIX = 'tmp'

export const ACCOUNT_KEY_PREFIX = 'users'

export const WORKSPACE_KEY_PREFIX = 'workspaces'

export const UPLOAD_SIZE_MIN = 1

export const UNAVAILABLE_OBJECT_ERRORS = [
  'NoSuchKey',
  'NotFound',
  'PreconditionFailed',
]

export const STORAGE_CONNECT_TIMEOUT_MS = 5_000

export const STORAGE_ACTION = {
  PUT: 'put',
  SIGN: 'sign',
  HEAD: 'head',
  COPY: 'copy',
  READ: 'read',
  REMOVE: 'remove',
} as const
