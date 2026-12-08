import type { DefaultEventsMap, Socket } from 'socket.io'
import type { SOCKET_ERROR_CODE } from '@atrium/shared'
import type { AuthUser } from '@modules/auth'

export type SocketErrorCode =
  (typeof SOCKET_ERROR_CODE)[keyof typeof SOCKET_ERROR_CODE]

export interface SocketErrorData {
  code: SocketErrorCode
}

export interface SocketError extends Error {
  data: SocketErrorData
}

export interface SocketData {
  user?: AuthUser
}

export type AuthSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  SocketData
>
