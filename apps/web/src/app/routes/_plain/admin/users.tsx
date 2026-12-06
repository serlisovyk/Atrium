import { createFileRoute } from '@tanstack/react-router'
import { adminUsersSearchSchema } from '@features/admin'
import { requireServerAdmin } from '@features/auth'
import { AdminUsersPage } from '@pages/admin-users-page'

export const Route = createFileRoute('/_plain/admin/users')({
  validateSearch: adminUsersSearchSchema,
  beforeLoad: ({ context }) => requireServerAdmin(context.queryClient),
  component: AdminUsersPage,
})
