import { createFileRoute } from '@tanstack/react-router'
import { ShellLayout } from '@app/layout'
import { requireSession } from '@features/auth'

export const Route = createFileRoute('/_shell')({
  beforeLoad: ({ context, location }) => {
    return requireSession(context.queryClient, location.href)
  },
  component: ShellLayout,
})
