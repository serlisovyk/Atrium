import { createFileRoute } from '@tanstack/react-router'
import { redirectToWorkspace } from '@features/workspaces'
import { NoWorkspacePage } from '@pages/no-workspace-page'

export const Route = createFileRoute('/_shell/')({
  beforeLoad: ({ context }) => redirectToWorkspace(context.queryClient),
  component: NoWorkspacePage,
})
