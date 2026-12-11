import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { getWorkspaceName } from '@features/workspaces'
import { ProjectsPage } from '@pages/projects-page'

export const Route = createFileRoute('/_shell/workspaces/$slug/projects/')({
  head: ({ matches, match, params }) =>
    getPageHead(
      matches,
      i18n.t('titles.projects'),
      getWorkspaceName(match.context.queryClient, params.slug),
    ),
  component: ProjectsPage,
})
