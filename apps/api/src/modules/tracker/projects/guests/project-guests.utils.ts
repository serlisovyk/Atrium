import type { ProjectGuest } from '@atrium/shared'
import type { ToAvatarUrl } from '@modules/platform/files/avatars'
import type { ProjectGuestRow } from './project-guests.types'

export function toProjectGuest(
  row: ProjectGuestRow,
  toAvatarUrl: ToAvatarUrl,
): ProjectGuest {
  const {
    createdAt,
    membership: { user },
  } = row

  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: toAvatarUrl(user.avatarFile),
    addedAt: createdAt.toISOString(),
  }
}
