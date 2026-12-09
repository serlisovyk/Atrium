import { createFileRoute } from '@tanstack/react-router'
import { loadWorkspace, requireWorkspaceEditor } from '@features/workspaces'
import { ProjectSettingsPage } from '@pages/project-settings-page'

export const Route = createFileRoute(
  '/_shell/workspaces/$slug/projects/$key/settings',
)({
  loader: async ({ context, params }) => {
    const workspace = await loadWorkspace(context.queryClient, params.slug)

    requireWorkspaceEditor(workspace)
  },
  component: ProjectSettingsPage,
})
