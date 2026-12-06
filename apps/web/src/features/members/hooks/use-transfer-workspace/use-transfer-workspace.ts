import { useNavigate, useRouter } from '@tanstack/react-router'
import { useWorkspace } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { useTransferWorkspaceMutation } from '../../queries'

export function useTransferWorkspace() {
  const navigate = useNavigate()
  const router = useRouter()

  const { slug } = useWorkspace()

  const {
    transferWorkspace,
    isPending,
    isError: isFailed,
  } = useTransferWorkspaceMutation(slug)

  const openMembers = async () => {
    await router.invalidate()

    await navigate({ to: ROUTES.MEMBERS, params: { slug } })
  }

  const transfer = (userId: string) =>
    transferWorkspace({ userId }, { onSuccess: () => void openMembers() })

  return { isPending, isFailed, transfer }
}
