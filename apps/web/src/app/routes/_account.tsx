import { createFileRoute } from '@tanstack/react-router'
import { AccountLayout } from '@app/layout'
import { requireSession } from '@features/auth'

export const Route = createFileRoute('/_account')({
  beforeLoad: ({ context, location }) => {
    return requireSession(context.queryClient, location.href)
  },
  component: AccountLayout,
})
