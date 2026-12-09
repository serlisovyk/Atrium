import type { PresenceUser } from '@atrium/shared'

export interface ProjectPresenceState {
  projectId: string
  users: readonly PresenceUser[]
}
