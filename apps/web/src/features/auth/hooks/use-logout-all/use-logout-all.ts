import { useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useLogoutAllMutation } from '../use-logout-all-mutation'

export function useLogoutAll() {
  const navigate = useNavigate()

  const { mutate, isPending, isError } = useLogoutAllMutation()

  const logoutAll = () => {
    if (isPending) return

    mutate(undefined, {
      onSuccess: () => void navigate({ to: ROUTES.LOGIN, replace: true }),
    })
  }

  return { logoutAll, isPending, isError }
}
