import { getRouteApi } from '@tanstack/react-router'
import { useWorkspaceQuery } from '../../queries'

const workspaceRoute = getRouteApi('/_shell/workspaces/$slug')

export function useWorkspace() {
  const { slug } = workspaceRoute.useParams()

  const { workspace } = useWorkspaceQuery(slug)

  return workspace
}
