import type { Member } from '@atrium/shared'
import type { MemberRow } from './members.types'

export function toMember({ role, createdAt, user }: MemberRow): Member {
  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    role,
    joinedAt: createdAt.toISOString(),
  }
}
