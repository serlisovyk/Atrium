import { useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useDeleteAccountMutation } from '../../queries'
import { getOwnedWorkspaces } from '../../utils/get-owned-workspaces'

export function useDeleteAccount() {
  const navigate = useNavigate()

  const leavePage = () => {
    return navigate({ to: ROUTES.LOGIN, search: { deleted: true }, replace: true })
  }

  const { deleteAccount, error } = useDeleteAccountMutation(leavePage)

  const ownedWorkspaces = getOwnedWorkspaces(error)

  return { deleteAccount, ownedWorkspaces }
}
