import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { adminUsersSearchSchema } from '@features/admin'
import { requireServerAdmin } from '@features/auth'
import { AdminUsersPage } from '@pages/admin-users-page'

export const Route = createFileRoute('/_account/admin/users')({
  head: ({ matches }) =>
    getPageHead(matches, i18n.t('titles.users'), i18n.t('titles.administration')),
  validateSearch: adminUsersSearchSchema,
  beforeLoad: ({ context }) => requireServerAdmin(context.queryClient),
  component: AdminUsersPage,
})
