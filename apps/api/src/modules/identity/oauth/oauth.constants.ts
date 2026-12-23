import type { RateLimitOptions } from '@common/throttler'
import { API_PREFIX, MS_PER_MINUTE, MS_PER_SECOND } from '@shared/constants'

export const OAUTH_PROVIDER_OFF_MESSAGE =
  'The sign-in through this provider is not set up'

export const OAUTH_COOKIE_NAME = 'atrium_oauth'

export const OAUTH_PATH = `/${API_PREFIX}/auth/oauth`

export const OAUTH_COOKIE_MAX_AGE_MS = 10 * MS_PER_MINUTE

export const OAUTH_FAILURE_PATH = '/login'

export const OAUTH_REQUEST_TIMEOUT_MS = 5 * MS_PER_SECOND

export const OAUTH_CALLBACK_SUFFIX = '/callback'

export const OAUTH_PROVIDERS_RATE_LIMIT: RateLimitOptions = {
  limit: 20,
  ttl: MS_PER_MINUTE,
}

export const OAUTH_GUARD_OPTIONS = { session: false, property: 'oauthOutcome' }

export const SPLIT_CHARACTER_PATTERN = /[\uD800-\uDBFF]$/

export const OAUTH_TOKEN_HEADERS = { Accept: 'application/json' }
