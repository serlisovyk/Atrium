import { createFileRoute } from '@tanstack/react-router'
import { AuthLayout } from '@app/layout'
import { redirectGuest } from '@features/auth'

export const Route = createFileRoute('/_auth')({
  beforeLoad: ({ context }) => redirectGuest(context.queryClient),
  component: AuthLayout,
})
