import { createFileRoute } from '@tanstack/react-router'
import { requireWorkspaceManager } from '@features/workspaces'
import { SettingsPage } from '@pages/settings-page'

export const Route = createFileRoute('/_shell/workspaces/$slug/settings')({
  loader: async ({ parentMatchPromise }) => {
    const { loaderData } = await parentMatchPromise

    requireWorkspaceManager(loaderData?.workspace)
  },
  component: SettingsPage,
})
