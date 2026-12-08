import { useNavigate, useSearch } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'

export function useAdminUsersSearch() {
  const navigate = useNavigate()

  const { searchTerm, page = 1 } = useSearch({ from: '/_account/admin/users' })

  const search = (nextSearchTerm: string | undefined) => {
    void navigate({
      to: ROUTES.ADMIN_USERS,
      search: { searchTerm: nextSearchTerm },
    })
  }

  const changePage = (nextPage: number) => {
    void navigate({
      to: ROUTES.ADMIN_USERS,
      search: (previous) => ({
        ...previous,
        page: nextPage === 1 ? undefined : nextPage,
      }),
    })
  }

  const replacePage = (nextPage: number) => {
    void navigate({
      to: ROUTES.ADMIN_USERS,
      search: (previous) => ({
        ...previous,
        page: nextPage === 1 ? undefined : nextPage,
      }),
      replace: true,
    })
  }

  return { searchTerm, page, search, changePage, replacePage }
}
