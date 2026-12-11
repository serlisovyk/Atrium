import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { getWorkspaceName, requireWorkspaceManager } from '@features/workspaces'
import { SettingsPage } from '@pages/settings-page'

export const Route = createFileRoute('/_shell/workspaces/$slug/settings')({
  head: ({ matches, match, params }) =>
    getPageHead(
      matches,
      i18n.t('titles.settings'),
      getWorkspaceName(match.context.queryClient, params.slug),
    ),
  loader: async ({ parentMatchPromise }) => {
    const { loaderData } = await parentMatchPromise

    requireWorkspaceManager(loaderData?.workspace)
  },
  component: SettingsPage,
})
