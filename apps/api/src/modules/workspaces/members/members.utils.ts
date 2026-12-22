import { WORKSPACE_ROLE, type Member, type ProjectMember } from '@atrium/shared'
import type { ToAvatarUrl } from '@modules/platform/files/avatars'
import { Prisma } from '@common/prisma'
import { escapeLikeText } from '@shared/utils'
import type { MemberRow } from './members.types'

export function toProjectMember(
  row: MemberRow,
  toAvatarUrl: ToAvatarUrl,
): ProjectMember {
  const { role, user } = row

  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: toAvatarUrl(user.avatarFile),
    role,
  }
}

function toNameFilter(
  searchTerm: string | undefined,
): Prisma.MembershipWhereInput | undefined {
  if (!searchTerm) return

  const name = {
    contains: escapeLikeText(searchTerm),
    mode: Prisma.QueryMode.insensitive,
  }

  return { user: { name } }
}

export function toProjectMembersWhere(
  workspaceId: string,
  projectId: string,
  searchTerm: string | undefined,
): Prisma.MembershipWhereInput {
  const canOpenProject: Prisma.MembershipWhereInput = {
    OR: [
      { role: { not: WORKSPACE_ROLE.GUEST } },
      { projects: { some: { projectId } } },
    ],
  }

  const filters = [{ workspaceId }, canOpenProject]

  const nameFilter = toNameFilter(searchTerm)

  if (nameFilter) filters.push(nameFilter)

  return { AND: filters }
}

export function toMember(row: MemberRow, toAvatarUrl: ToAvatarUrl): Member {
  const { role, createdAt, user } = row

  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: toAvatarUrl(user.avatarFile),
    role,
    joinedAt: createdAt.toISOString(),
  }
}
