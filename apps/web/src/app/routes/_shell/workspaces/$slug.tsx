import { createFileRoute } from '@tanstack/react-router'
import { loadWorkspace, WorkspaceLayer } from '@features/workspaces'
import { NotFoundPage } from '@pages/not-found-page'

export const Route = createFileRoute('/_shell/workspaces/$slug')({
  loader: async ({ context, params }) => ({
    workspace: await loadWorkspace(context.queryClient, params.slug),
  }),
  notFoundComponent: NotFoundPage,
  component: WorkspaceLayer,
})
