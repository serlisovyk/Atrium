import type { User } from '@atrium/shared'

export function dropAvatar(user: User): User {
  return { ...user, avatarUrl: null }
}
