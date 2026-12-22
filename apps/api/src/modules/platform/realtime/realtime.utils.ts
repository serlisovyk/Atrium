import type { PresenceUser } from '@atrium/shared'
import {
  PROJECT_ROOM_PREFIX,
  ROOM_SEPARATOR,
  USER_ROOM_PREFIX,
  WORKSPACE_ROOM_PREFIX,
} from './realtime.constants'
import type { SocketError, SocketErrorCode } from './realtime.types'

export function toUserRoom(userId: string): string {
  return `${USER_ROOM_PREFIX}${ROOM_SEPARATOR}${userId}`
}

export function toWorkspaceRoom(workspaceId: string): string {
  return `${WORKSPACE_ROOM_PREFIX}${ROOM_SEPARATOR}${workspaceId}`
}

export function toProjectRoom(projectId: string): string {
  return `${PROJECT_ROOM_PREFIX}${ROOM_SEPARATOR}${projectId}`
}

export function readProjectId(room: string): string | null {
  const prefix = `${PROJECT_ROOM_PREFIX}${ROOM_SEPARATOR}`

  if (!room.startsWith(prefix)) return null

  return room.slice(prefix.length)
}

export function toPresenceUsers(
  people: readonly Partial<PresenceUser>[],
  excludedIds: readonly string[] = [],
): PresenceUser[] {
  const byId = new Map<string, PresenceUser>()

  for (const { id, name, avatarUrl = null } of people) {
    if (id === undefined || name === undefined || excludedIds.includes(id)) continue

    byId.set(id, { id, name, avatarUrl })
  }

  return [...byId.values()].sort(
    (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
  )
}

export function toSocketError(code: SocketErrorCode): SocketError {
  return Object.assign(new Error(code), { data: { code } })
}

export function readHandshakeToken(auth: unknown): unknown {
  if (typeof auth !== 'object' || auth === null || !('token' in auth)) {
    return
  }

  return auth.token
}

export function ignoreError(): void {
  return
}
