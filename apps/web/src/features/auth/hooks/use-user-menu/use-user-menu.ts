import { useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useLogoutMutation } from '../use-logout-mutation'
import { useSession } from '../use-session'

export function useUserMenu() {
  const navigate = useNavigate()

  const { user } = useSession()
  const { mutate, isPending } = useLogoutMutation()

  const logout = () => {
    if (isPending) return

    mutate(undefined, {
      onSuccess: () => void navigate({ to: ROUTES.LOGIN, replace: true }),
    })
  }

  const openAccount = () => void navigate({ to: ROUTES.ACCOUNT })

  return { user, logout, openAccount }
}
