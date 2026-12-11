import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { getWorkspaceName } from '@features/workspaces'
import { OverviewPage } from '@pages/overview-page'

export const Route = createFileRoute('/_shell/workspaces/$slug/')({
  head: ({ matches, match, params }) =>
    getPageHead(
      matches,
      i18n.t('titles.overview'),
      getWorkspaceName(match.context.queryClient, params.slug),
    ),
  component: OverviewPage,
})
