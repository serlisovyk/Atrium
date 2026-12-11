import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { loadWorkspace, requireWorkspaceEditor } from '@features/workspaces'
import { ProjectSettingsPage } from '@pages/project-settings-page'

export const Route = createFileRoute(
  '/_shell/workspaces/$slug/projects/$key/settings',
)({
  head: ({ matches, params }) =>
    getPageHead(matches, i18n.t('titles.settings'), params.key),
  loader: async ({ context, params }) => {
    const workspace = await loadWorkspace(context.queryClient, params.slug)

    requireWorkspaceEditor(workspace)
  },
  component: ProjectSettingsPage,
})
