export const USER_ROOM_PREFIX = 'user'

export const WORKSPACE_ROOM_PREFIX = 'workspace'

export const PROJECT_ROOM_PREFIX = 'project'

// Pub/sub clients wait for Redis as long as it takes: a command timeout or a retry limit would reject
// the subscription of the adapter, which nobody awaits.
export const ADAPTER_CLIENT_OPTIONS = {
  lazyConnect: false,
  commandTimeout: undefined,
  maxRetriesPerRequest: null,
} as const

export const PRESENCE_DISCONNECT_DELAY_MS = 2000

export const REFUSED = { ok: false } as const

export const JOINED = { ok: true } as const
