import type { JwtService } from '@nestjs/jwt'
import { SOCKET_ERROR_CODE } from '@atrium/shared'
import { MS_PER_SECOND } from '@shared/constants'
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

// The token is already verified: a missing `exp` counts as expired, so the socket closes at once.
export function readTokenExpiry(jwtService: JwtService, token: string): number {
  const payload = jwtService.decode<{ exp?: number } | null>(token)

  return (payload?.exp ?? 0) * MS_PER_SECOND
}

export function readHandshakeToken(auth: unknown): unknown {
  if (typeof auth !== 'object' || auth === null) return undefined

  return (auth as Record<string, unknown>).token
}
