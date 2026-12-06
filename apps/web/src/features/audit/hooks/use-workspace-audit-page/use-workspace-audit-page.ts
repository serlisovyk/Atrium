import { getRouteApi } from '@tanstack/react-router'

const logRoute = getRouteApi('/_shell/workspaces/$slug/log')

export function useWorkspaceAuditPage() {
  const navigate = logRoute.useNavigate()

  const { page = 1 } = logRoute.useSearch()

  const changePage = (nextPage: number) => {
    void navigate({ search: { page: nextPage === 1 ? undefined : nextPage } })
  }

  const replacePage = (nextPage: number) => {
    void navigate({
      search: { page: nextPage === 1 ? undefined : nextPage },
      replace: true,
    })
  }

  return { page, changePage, replacePage }
}
