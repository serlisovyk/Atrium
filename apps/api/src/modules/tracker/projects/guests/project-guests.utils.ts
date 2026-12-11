import type { ProjectGuest } from '@atrium/shared'
import type { ProjectGuestRow } from './project-guests.types'

export function toProjectGuest(row: ProjectGuestRow): ProjectGuest {
  const {
    createdAt,
    membership: { user },
  } = row

  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    addedAt: createdAt.toISOString(),
  }
}
