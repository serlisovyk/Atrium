export const NODE_ENV = {
  DEVELOPMENT: 'development',
  TEST: 'test',
  PRODUCTION: 'production',
} as const

export const LOG_LEVEL = {
  FATAL: 'fatal',
  ERROR: 'error',
  WARN: 'warn',
  INFO: 'info',
  DEBUG: 'debug',
  TRACE: 'trace',
  SILENT: 'silent',
} as const

export const DEFAULT_LOG_LEVEL = {
  [NODE_ENV.DEVELOPMENT]: LOG_LEVEL.DEBUG,
  [NODE_ENV.TEST]: LOG_LEVEL.ERROR,
  [NODE_ENV.PRODUCTION]: LOG_LEVEL.INFO,
} as const

export const QUEUE_PREFIX = 'atrium'

export const TEST_QUEUE_PREFIX = 'atrium-test'

export const DEFAULT_PORT = 3000

export const DEFAULT_DEMO_PASSWORD = 'demo-pass-123'

export const TRAILING_SLASHES_PATTERN = /\/+$/

export const MIN_PORT = 1

export const MAX_PORT = 65535

export const JWT_SECRET_MIN_LENGTH = 32

export const POSTGRES_PROTOCOL_PATTERN = /^postgres(ql)?$/

export const REDIS_PROTOCOL_PATTERN = /^rediss?$/
