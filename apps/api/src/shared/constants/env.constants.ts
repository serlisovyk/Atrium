export const NODE_ENV = {
  DEVELOPMENT: 'development',
  TEST: 'test',
  PRODUCTION: 'production',
} as const

export const DEFAULT_PORT = 3000

export const TRAILING_SLASHES_PATTERN = /\/+$/

export const MIN_PORT = 1

export const MAX_PORT = 65535

export const JWT_SECRET_MIN_LENGTH = 32

export const POSTGRES_PROTOCOL_PATTERN = /^postgres(ql)?$/

export const REDIS_PROTOCOL_PATTERN = /^rediss?$/
