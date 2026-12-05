import { createFileRoute } from '@tanstack/react-router'
import { PlainLayout } from '@app/layout'
import { requireSession } from '@features/auth'

export const Route = createFileRoute('/_plain')({
  beforeLoad: ({ context, location }) => {
    return requireSession(context.queryClient, location.href)
  },
  component: PlainLayout,
})
