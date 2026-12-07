import type { ProjectGuest } from '@atrium/shared'
import type { ProjectGuestRow } from './project-guests.types'

export function toProjectGuest({
  createdAt,
  membership: { user },
}: ProjectGuestRow): ProjectGuest {
  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    addedAt: createdAt.toISOString(),
  }
}
