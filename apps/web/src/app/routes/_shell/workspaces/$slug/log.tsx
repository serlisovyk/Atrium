import { createFileRoute } from '@tanstack/react-router'
import { auditSearchSchema } from '@features/audit'
import { requireWorkspaceManager } from '@features/workspaces'
import { WorkspaceLogPage } from '@pages/workspace-log-page'

export const Route = createFileRoute('/_shell/workspaces/$slug/log')({
  validateSearch: auditSearchSchema,
  loader: async ({ parentMatchPromise }) => {
    const { loaderData } = await parentMatchPromise

    requireWorkspaceManager(loaderData?.workspace)
  },
  component: WorkspaceLogPage,
})
