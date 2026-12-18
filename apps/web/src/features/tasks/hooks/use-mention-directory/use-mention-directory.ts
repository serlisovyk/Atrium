import { useSessionQuery } from '@features/auth'
import { useMembersQuery } from '@features/members'
import { useWorkspace } from '@features/workspaces'
import type { MentionDirectory } from '@shared/mentions'

export function useMentionDirectory(): MentionDirectory {
  const { slug } = useWorkspace()

  const { members } = useMembersQuery(slug)
  const { user } = useSessionQuery()

  const names = new Map((members ?? []).map(({ userId, name }) => [userId, name]))

  return { names, currentUserId: user?.id ?? null }
}
