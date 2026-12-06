import { useNavigate } from '@tanstack/react-router'
import { useWorkspace } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { useLeaveWorkspaceMutation } from '../../queries'

export function useLeaveWorkspace() {
  const navigate = useNavigate()

  const { slug } = useWorkspace()

  const { leaveWorkspace, isError: isFailed } = useLeaveWorkspaceMutation(slug)

  const leave = () => {
    leaveWorkspace(undefined, {
      onSuccess: () => void navigate({ to: ROUTES.HOME }),
    })
  }

  return { isFailed, leave }
}
