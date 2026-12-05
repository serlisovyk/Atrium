import { createFileRoute } from '@tanstack/react-router'
import { BaseLayout } from '@app/layout'
import { requireSession } from '@features/auth'

export const Route = createFileRoute('/_shell')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.queryClient, location.href),
  component: BaseLayout,
})
