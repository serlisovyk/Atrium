export const REDIS_CONNECT_TIMEOUT_MS = 2000

export const REDIS_COMMAND_TIMEOUT_MS = 2000

export const REDIS_MAX_RETRIES_PER_REQUEST = 1

export const ADAPTER_CLIENT_OPTIONS = {
  lazyConnect: false,
  commandTimeout: undefined,
  maxRetriesPerRequest: null,
} as const

export const COUNTER_KEY_PREFIX = 'counter:'

export const SET_EXPIRY_MODE = 'PX'

export const SET_IF_ABSENT = 'NX'

export const HIT_COUNT_INDEX = 1

export const HIT_TTL_INDEX = 2

export const EMPTY_COUNTER = { hits: 0, ttlMs: 0 } as const

export const ADAPTER_KEY_PREFIX = 'socket.io'
