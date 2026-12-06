import { useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useLogoutMutation, useSessionQuery } from '../../queries'

export function useUserMenu() {
  const navigate = useNavigate()

  const { user } = useSessionQuery()
  const { logout: mutate, isPending } = useLogoutMutation()

  const logout = () => {
    if (isPending) return

    mutate(undefined, {
      onSuccess: () => void navigate({ to: ROUTES.LOGIN, replace: true }),
    })
  }

  const openAccount = () => void navigate({ to: ROUTES.ACCOUNT })

  return { user, logout, openAccount }
}
