import { getRouteApi } from '@tanstack/react-router'
import { useOpenedProjectQuery } from '../../queries'

const projectPageRoute = getRouteApi(
  '/_shell/workspaces/$slug/projects/$key/_project',
)

export function useOpenProject() {
  const slug = projectPageRoute.useMatch({
    shouldThrow: false,
    select: ({ params }) => params.slug,
  })

  const key = projectPageRoute.useMatch({
    shouldThrow: false,
    select: ({ params }) => params.key,
  })

  const { project } = useOpenedProjectQuery(slug, key)

  return project
}
