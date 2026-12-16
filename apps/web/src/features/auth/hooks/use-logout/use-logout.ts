import { useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useLogoutMutation } from '../../queries'

export function useLogout() {
  const navigate = useNavigate()

  const leavePage = () => navigate({ to: ROUTES.LOGIN, replace: true })

  const { logout: mutate, isPending } = useLogoutMutation(leavePage)

  const logout = () => {
    if (isPending) return

    mutate()
  }

  return { logout, isPending }
}
