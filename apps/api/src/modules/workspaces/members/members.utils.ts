import type { Member } from '@atrium/shared'
import type { MemberRow } from './members.types'

export function toMember(row: MemberRow): Member {
  const { role, createdAt, user } = row

  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    role,
    joinedAt: createdAt.toISOString(),
  }
}
