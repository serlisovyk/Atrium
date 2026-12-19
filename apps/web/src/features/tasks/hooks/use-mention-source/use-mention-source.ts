import { useState } from 'react'
import { useProjectMembersQuery } from '@features/members'
import { useWorkspace } from '@features/workspaces'
import type { MentionSource } from '@shared/mentions'

export function useMentionSource(projectKey: string): MentionSource {
  const { slug } = useWorkspace()

  const [query, setQuery] = useState<string | null>(null)

  const { members, hasMore, loadMore } = useProjectMembersQuery(
    slug,
    projectKey,
    query,
  )

  return { candidates: members ?? [], hasMore, loadMore, search: setQuery }
}
