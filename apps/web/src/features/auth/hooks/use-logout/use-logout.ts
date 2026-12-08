import { useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useLogoutMutation } from '../../queries'

export function useLogout() {
  const navigate = useNavigate()

  const { logout: mutate, isPending } = useLogoutMutation()

  const logout = () => {
    if (isPending) return

    mutate(undefined, {
      onSuccess: () => void navigate({ to: ROUTES.LOGIN, replace: true }),
    })
  }

  return { logout, isPending }
}
