import type { RateLimitOptions } from '@common/throttler'
import {
  API_PREFIX,
  MS_PER_DAY,
  MS_PER_HOUR,
  MS_PER_MINUTE,
  MS_PER_SECOND,
} from '@shared/constants'

export const EMAIL_TAKEN_MESSAGE = 'Email is already taken'

export const PUBLIC_USER_SELECT = { id: true, email: true, name: true } as const

export const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password'

export const DUMMY_PASSWORD = 'dummy password of an account that does not exist'

export const UNAUTHORIZED_MESSAGE = 'Authentication is required'

export const BEARER_TOKEN_PATTERN = /^Bearer (\S+)$/i

export const IS_PUBLIC_KEY = 'isPublic'

export const REFRESH_COOKIE_NAME = 'atrium_refresh'

export const REFRESH_COOKIE_PATH = `/${API_PREFIX}/auth`

export const REFRESH_TOKEN_BYTES = 32

export const REFRESH_TOKEN_MAX_LENGTH = 128

export const REFRESH_TOKEN_TTL_DAYS = 30

export const REFRESH_TOKEN_TTL_MS = REFRESH_TOKEN_TTL_DAYS * MS_PER_DAY

export const REFRESH_REUSE_WINDOW_MS = 10 * MS_PER_SECOND

export const TOKEN_HASH_ALGORITHM = 'sha256'

export const TOKEN_HASH_ENCODING = 'hex'

export const TOKEN_ENCODING = 'base64url'

export const LOGIN_RATE_LIMIT: RateLimitOptions = {
  limit: 5,
  ttl: 15 * MS_PER_MINUTE,
}

export const REGISTER_RATE_LIMIT: RateLimitOptions = {
  limit: 3,
  ttl: MS_PER_HOUR,
}

export const REFRESH_RATE_LIMIT: RateLimitOptions = {
  limit: 20,
  ttl: MS_PER_MINUTE,
}

export const RATE_LIMIT_RETRY_AFTER_HEADER = 'Retry-After'
