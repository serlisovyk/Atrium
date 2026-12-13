import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { workspaceAuditSearchSchema } from '@features/audit'
import { getWorkspaceName, requireWorkspaceManager } from '@features/workspaces'
import { WorkspaceLogPage } from '@pages/workspace-log-page'

export const Route = createFileRoute('/_shell/workspaces/$slug/log')({
  head: ({ matches, match, params }) =>
    getPageHead(
      matches,
      i18n.t('titles.log'),
      getWorkspaceName(match.context.queryClient, params.slug),
    ),
  validateSearch: workspaceAuditSearchSchema,
  loader: async ({ parentMatchPromise }) => {
    const { loaderData } = await parentMatchPromise

    requireWorkspaceManager(loaderData?.workspace)
  },
  component: WorkspaceLogPage,
})
