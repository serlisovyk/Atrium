import { useProjectsQuery } from '@features/projects'
import { useWorkspacesQuery } from '@features/workspaces'
import type { CommandTargetKind } from '../../types'
import { toProjectTargets, toWorkspaceTargets } from '../../utils'

export function useCommandTargets(
  slug: string,
  kind: CommandTargetKind | undefined,
) {
  const { projects = [], isPending: isProjectsPending } = useProjectsQuery(slug)
  const { workspaces, isPending: isWorkspacesPending } = useWorkspacesQuery()

  if (kind === 'workspace') {
    return {
      targets: toWorkspaceTargets(workspaces),
      isPending: isWorkspacesPending,
    }
  }

  if (kind) {
    return {
      targets: toProjectTargets(projects, kind === 'activeProject'),
      isPending: isProjectsPending,
    }
  }

  return { targets: [], isPending: false }
}
