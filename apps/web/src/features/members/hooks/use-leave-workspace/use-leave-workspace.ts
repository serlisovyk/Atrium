import { useNavigate } from '@tanstack/react-router'
import { useWorkspace } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { useLeaveWorkspaceMutation } from '../use-leave-workspace-mutation'

export function useLeaveWorkspace() {
  const navigate = useNavigate()

  const { slug } = useWorkspace()

  const { mutate, isError } = useLeaveWorkspaceMutation(slug)

  const leave = () => {
    mutate(undefined, { onSuccess: () => void navigate({ to: ROUTES.HOME }) })
  }

  return { isFailed: isError, leave }
}
