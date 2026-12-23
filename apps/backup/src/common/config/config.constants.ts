export const NOT_SET_MESSAGE = 'must be set'

export const QUEUE_PREFIX = 'atrium'

export const TEST_QUEUE_PREFIX = 'atrium-test'

export const POSTGRES_PROTOCOL_PATTERN = /^postgres(ql)?$/

export const REDIS_PROTOCOL_PATTERN = /^rediss?$/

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
