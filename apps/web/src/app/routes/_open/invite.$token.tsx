import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { redirectInviteMember } from '@features/invites'
import { InvitePage } from '@pages/invite-page'

function InviteRoute() {
  const { token } = Route.useParams()

  return <InvitePage token={token} />
}

export const Route = createFileRoute('/_open/invite/$token')({
  head: ({ matches }) => getPageHead(matches, i18n.t('titles.invitation')),
  beforeLoad: ({ context, params }) => {
    return redirectInviteMember(context.queryClient, params.token)
  },
  component: InviteRoute,
})
