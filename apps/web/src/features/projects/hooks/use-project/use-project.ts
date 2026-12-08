import { getRouteApi } from '@tanstack/react-router'
import { useProjectQuery } from '../../queries'

const projectRoute = getRouteApi('/_shell/workspaces/$slug/projects/$key')

export function useProject() {
  const { slug, key } = projectRoute.useParams()

  const { project } = useProjectQuery(slug, key)

  return project
}
