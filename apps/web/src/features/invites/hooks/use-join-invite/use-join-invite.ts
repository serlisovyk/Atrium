import { useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useAcceptInviteMutation } from '../../queries'

export function useJoinInvite(token: string) {
  const navigate = useNavigate()

  const { acceptInvite, isPending, isError, isFull } = useAcceptInviteMutation(token)

  const join = () => {
    acceptInvite(undefined, {
      onSuccess: ({ workspaceSlug }) => {
        void navigate({
          to: ROUTES.WORKSPACE,
          params: { slug: workspaceSlug },
          replace: true,
        })
      },
    })
  }

  return { join, isPending, isFull, isFailed: isError && !isFull }
}
