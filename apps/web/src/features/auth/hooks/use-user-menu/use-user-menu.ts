import { useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import {
  useLogoutMutation,
  useServerAdminQuery,
  useSessionQuery,
} from '../../queries'

export function useUserMenu() {
  const navigate = useNavigate()

  const { user } = useSessionQuery()
  const { isServerAdmin } = useServerAdminQuery()
  const { logout: mutate, isPending } = useLogoutMutation()

  const logout = () => {
    if (isPending) return

    mutate(undefined, {
      onSuccess: () => void navigate({ to: ROUTES.LOGIN, replace: true }),
    })
  }

  const openAccount = () => void navigate({ to: ROUTES.ACCOUNT })

  const openAdminUsers = () => void navigate({ to: ROUTES.ADMIN_USERS })

  const openAdminAudit = () => void navigate({ to: ROUTES.ADMIN_AUDIT })

  return {
    user,
    isServerAdmin,
    logout,
    openAccount,
    openAdminUsers,
    openAdminAudit,
  }
}
