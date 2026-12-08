import { getRouteApi } from '@tanstack/react-router'

const auditRoute = getRouteApi('/_account/admin/audit')

export function useAccountAuditPage() {
  const navigate = auditRoute.useNavigate()

  const { page = 1 } = auditRoute.useSearch()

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
