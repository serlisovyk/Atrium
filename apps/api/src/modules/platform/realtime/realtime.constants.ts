export const USER_ROOM_PREFIX = 'user'

export const WORKSPACE_ROOM_PREFIX = 'workspace'

export const PROJECT_ROOM_PREFIX = 'project'

export const PRESENCE_DISCONNECT_DELAY_MS = 2000

export const REFUSED = { ok: false } as const

export const JOINED = { ok: true } as const

export const ROOM_SEPARATOR = ':'

export const SOCKET_IO_EVENT = {
  DISCONNECT: 'disconnect',
  DISCONNECTING: 'disconnecting',
} as const
