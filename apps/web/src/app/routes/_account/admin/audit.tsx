import { createFileRoute } from '@tanstack/react-router'
import { auditSearchSchema } from '@features/audit'
import { requireServerAdmin } from '@features/auth'
import { AdminAuditPage } from '@pages/admin-audit-page'

export const Route = createFileRoute('/_account/admin/audit')({
  validateSearch: auditSearchSchema,
  beforeLoad: ({ context }) => requireServerAdmin(context.queryClient),
  component: AdminAuditPage,
})
