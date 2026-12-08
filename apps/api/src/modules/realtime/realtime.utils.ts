import { SOCKET_ERROR_CODE } from '@atrium/shared'
import {
  PROJECT_ROOM_PREFIX,
  USER_ROOM_PREFIX,
  WORKSPACE_ROOM_PREFIX,
} from './realtime.constants'
import type { SocketError, SocketErrorCode } from './realtime.types'

export function toUserRoom(userId: string): string {
  return `${USER_ROOM_PREFIX}:${userId}`
}

export function toWorkspaceRoom(workspaceId: string): string {
  return `${WORKSPACE_ROOM_PREFIX}:${workspaceId}`
}

export function toProjectRoom(projectId: string): string {
  return `${PROJECT_ROOM_PREFIX}:${projectId}`
}

export function toSocketError(
  code: SocketErrorCode = SOCKET_ERROR_CODE.UNAUTHORIZED,
): SocketError {
  return Object.assign(new Error(code), { data: { code } })
}

export function readHandshakeToken(auth: unknown): unknown {
  if (typeof auth !== 'object' || auth === null) return undefined

  return (auth as Record<string, unknown>).token
}
