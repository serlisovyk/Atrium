import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { auditSearchSchema } from '@features/audit'
import { requireServerAdmin } from '@features/auth'
import { AdminAuditPage } from '@pages/admin-audit-page'

export const Route = createFileRoute('/_account/admin/audit')({
  head: ({ matches }) =>
    getPageHead(
      matches,
      i18n.t('titles.accountLog'),
      i18n.t('titles.administration'),
    ),
  validateSearch: auditSearchSchema,
  beforeLoad: ({ context }) => requireServerAdmin(context.queryClient),
  component: AdminAuditPage,
})
