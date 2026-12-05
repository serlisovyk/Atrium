import { createFileRoute } from '@tanstack/react-router'
import { redirectToWorkspace } from '@features/workspaces'

export const Route = createFileRoute('/_shell/')({
  beforeLoad: ({ context }) => redirectToWorkspace(context.queryClient),
})
