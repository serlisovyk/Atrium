import type { FailureLimitOptions } from '@common/failure-limiter'
import type { RateLimitOptions } from '@common/throttler'
import { API_PREFIX, MS_PER_HOUR, MS_PER_MINUTE } from '@shared/constants'

export const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password'

export const DUMMY_PASSWORD = 'dummy password of an account that does not exist'

export const BEARER_TOKEN_PATTERN = /^Bearer (\S+)$/i

export const JWT_STRATEGY = 'jwt'

export const HTTP_CONTEXT_TYPE = 'http'

export const LOGIN_EMAIL_KEY_PREFIX = 'login-email:'

export const IS_PUBLIC_KEY = 'isPublic'

export const IS_OPTIONAL_AUTH_KEY = 'isOptionalAuth'

export const REFRESH_COOKIE_NAME = 'atrium_refresh'

export const REFRESH_COOKIE_PATH = `/${API_PREFIX}/auth`

export const REFRESH_TOKEN_MAX_LENGTH = 128

export const PASSPORT_AUTHENTICATE_OPTIONS = { session: false }

export const LOGIN_RATE_LIMIT: RateLimitOptions = {
  limit: 5,
  ttl: 15 * MS_PER_MINUTE,
}

export const LOGIN_EMAIL_FAILURE_LIMIT: FailureLimitOptions = {
  limit: 10,
  ttl: MS_PER_HOUR,
}

export const REGISTER_RATE_LIMIT: RateLimitOptions = {
  limit: 3,
  ttl: MS_PER_HOUR,
}

export const REFRESH_RATE_LIMIT: RateLimitOptions = {
  limit: 20,
  ttl: MS_PER_MINUTE,
}
