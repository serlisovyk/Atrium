import { useSessionQuery } from '@features/auth'
import { useWorkspace } from '@features/workspaces'
import { useRemoveTaskLinkMutation, useTaskLinksQuery } from '../../queries'
import type { TaskLinksProps } from '../../types'
import { getLinkAccess, getLinkGroups } from '../../utils'

export function useTaskLinks({ task, projectKey, isArchived }: TaskLinksProps) {
  const { slug, role } = useWorkspace()

  const { user } = useSessionQuery()

  const { links, isError, refetch } = useTaskLinksQuery(
    slug,
    projectKey,
    task.number,
  )

  const { removeLink, isError: isRemoveFailed } = useRemoveTaskLinkMutation(
    slug,
    projectKey,
    task.number,
  )

  const canLink = getLinkAccess(role, user?.id, task, isArchived)

  const groups = links ? getLinkGroups(links) : []

  const isFailed = isError && links === undefined
  const isPending = !isFailed && links === undefined

  const retry = () => {
    void refetch()
  }

  return { groups, canLink, isPending, isFailed, isRemoveFailed, retry, removeLink }
}
