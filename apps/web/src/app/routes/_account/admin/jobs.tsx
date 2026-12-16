import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { requireServerAdmin } from '@features/auth'
import { AdminJobsPage } from '@pages/admin-jobs-page'

export const Route = createFileRoute('/_account/admin/jobs')({
  head: ({ matches }) =>
    getPageHead(
      matches,
      i18n.t('titles.adminJobs'),
      i18n.t('titles.administration'),
    ),
  beforeLoad: ({ context }) => requireServerAdmin(context.queryClient),
  component: AdminJobsPage,
})
