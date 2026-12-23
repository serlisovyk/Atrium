export const NOT_SET_MESSAGE = 'must be set'

export const NOT_SET_OR_HTTP_URL_MESSAGE =
  'must be set to an http or https URL, or left empty for AWS'

export const SET_WITH_GITHUB_SECRET_MESSAGE =
  'must be set together with GITHUB_CLIENT_SECRET'

export const SET_WITH_GITHUB_ID_MESSAGE =
  'must be set together with GITHUB_CLIENT_ID'

export const SET_WITH_GOOGLE_SECRET_MESSAGE =
  'must be set together with GOOGLE_CLIENT_SECRET'

export const SET_WITH_GOOGLE_ID_MESSAGE =
  'must be set together with GOOGLE_CLIENT_ID'

export const QUEUE_PREFIX = 'atrium'

export const TEST_QUEUE_PREFIX = 'atrium-test'

export const TRAILING_SLASHES_PATTERN = /\/+$/

export const MIN_PORT = 1

export const MAX_PORT = 65535

export const JWT_SECRET_MIN_LENGTH = 32

export const POSTGRES_PROTOCOL_PATTERN = /^postgres(ql)?$/

export const REDIS_PROTOCOL_PATTERN = /^rediss?$/

export const STORAGE_PROTOCOL_PATTERN = /^https?$/

export const EMAIL_LIST_SEPARATOR = ','

export const BOOLEAN_VALUES = { TRUE: 'true', FALSE: 'false' } as const

export const NODE_ENV = {
  DEVELOPMENT: 'development',
  TEST: 'test',
  PRODUCTION: 'production',
} as const
