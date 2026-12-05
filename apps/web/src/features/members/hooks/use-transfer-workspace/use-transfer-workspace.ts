import { useNavigate, useRouter } from '@tanstack/react-router'
import { useWorkspace } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { useTransferWorkspaceMutation } from '../use-transfer-workspace-mutation'

export function useTransferWorkspace() {
  const navigate = useNavigate()
  const router = useRouter()

  const { slug } = useWorkspace()

  const { mutate, isPending, isError } = useTransferWorkspaceMutation(slug)

  const openMembers = async () => {
    await router.invalidate()

    await navigate({ to: ROUTES.MEMBERS, params: { slug } })
  }

  const transfer = (userId: string) =>
    mutate({ userId }, { onSuccess: () => void openMembers() })

  return { isPending, isFailed: isError, transfer }
}
