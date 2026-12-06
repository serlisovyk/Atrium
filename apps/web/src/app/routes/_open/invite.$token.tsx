import { createFileRoute } from '@tanstack/react-router'
import { redirectInviteMember } from '@features/invites'
import { InvitePage } from '@pages/invite-page'

function InviteRoute() {
  const { token } = Route.useParams()

  return <InvitePage token={token} />
}

export const Route = createFileRoute('/_open/invite/$token')({
  beforeLoad: ({ context, params }) => {
    return redirectInviteMember(context.queryClient, params.token)
  },
  component: InviteRoute,
})
