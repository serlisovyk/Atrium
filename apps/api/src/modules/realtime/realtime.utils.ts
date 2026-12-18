import type { JwtService } from '@nestjs/jwt'
import { SOCKET_ERROR_CODE, type PresenceUser } from '@atrium/shared'
import { MS_PER_SECOND } from '@shared/constants'
import {
  PROJECT_ROOM_PREFIX,
  USER_ROOM_PREFIX,
  WORKSPACE_ROOM_PREFIX,
} from './realtime.constants'
import type {
  SocketError,
  SocketErrorCode,
  TokenExpiryPayload,
} from './realtime.types'

export function toUserRoom(userId: string): string {
  return `${USER_ROOM_PREFIX}:${userId}`
}

export function toWorkspaceRoom(workspaceId: string): string {
  return `${WORKSPACE_ROOM_PREFIX}:${workspaceId}`
}

export function toProjectRoom(projectId: string): string {
  return `${PROJECT_ROOM_PREFIX}:${projectId}`
}

export function readProjectId(room: string): string | null {
  const prefix = `${PROJECT_ROOM_PREFIX}:`

  if (!room.startsWith(prefix)) return null

  return room.slice(prefix.length)
}

export function toPresenceUsers(
  people: readonly Partial<PresenceUser>[],
  excludedIds: readonly string[] = [],
): PresenceUser[] {
  const byId = new Map<string, PresenceUser>()

  for (const { id, name } of people) {
    if (id === undefined || name === undefined || excludedIds.includes(id)) continue

    byId.set(id, { id, name })
  }

  return [...byId.values()].sort(
    (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
  )
}

export function toSocketError(
  code: SocketErrorCode = SOCKET_ERROR_CODE.UNAUTHORIZED,
): SocketError {
  return Object.assign(new Error(code), { data: { code } })
}

export function readTokenExpiry(jwtService: JwtService, token: string): number {
  const payload = jwtService.decode<TokenExpiryPayload | null>(token)

  return (payload?.exp ?? 0) * MS_PER_SECOND
}

export function readHandshakeToken(auth: unknown): unknown {
  if (typeof auth !== 'object' || auth === null || !('token' in auth)) {
    return undefined
  }

  return auth.token
}
