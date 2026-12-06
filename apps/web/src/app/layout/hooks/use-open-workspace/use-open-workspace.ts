import { useMatch } from '@tanstack/react-router'
import { useOpenedWorkspaceQuery } from '@features/workspaces'

export function useOpenWorkspace() {
  const slug = useMatch({
    from: '/_shell/workspaces/$slug',
    shouldThrow: false,
    select: ({ params }) => params.slug,
  })

  const { workspace } = useOpenedWorkspaceQuery(slug)

  return workspace
}
