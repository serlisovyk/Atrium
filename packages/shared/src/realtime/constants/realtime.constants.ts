export const SOCKET_PATH = '/api/socket.io'

export const SOCKET_EVENT = {
  JOIN_WORKSPACE: 'workspace:join',
  JOIN_PROJECT: 'project:join',
} as const

export const SOCKET_ERROR_CODE = {
  UNAUTHORIZED: 'UNAUTHORIZED',
  INTERNAL: 'INTERNAL',
} as const
