import { getRouteApi, useNavigate, useRouter } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'

const taskRoute = getRouteApi(
  '/_shell/workspaces/$slug/projects/$key/_project/tasks/$number',
)

export function useCloseTaskDialog() {
  const { slug, key } = taskRoute.useParams()

  const { history } = useRouter()

  const navigate = useNavigate()

  return () => {
    if (history.canGoBack()) {
      history.back()

      return
    }

    void navigate({
      to: ROUTES.PROJECT,
      params: { slug, key },
      search: (previous) => previous,
      replace: true,
    })
  }
}
