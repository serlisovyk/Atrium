import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { getWorkspaceName } from '@features/workspaces'
import { MembersPage } from '@pages/members-page'

export const Route = createFileRoute('/_shell/workspaces/$slug/members')({
  head: ({ matches, match, params }) =>
    getPageHead(
      matches,
      i18n.t('titles.members'),
      getWorkspaceName(match.context.queryClient, params.slug),
    ),
  component: MembersPage,
})
