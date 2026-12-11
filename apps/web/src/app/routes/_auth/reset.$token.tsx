import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { ResetPasswordPage } from '@pages/reset-password-page'

function ResetPasswordRoute() {
  const { token } = Route.useParams()

  return <ResetPasswordPage token={token} />
}

export const Route = createFileRoute('/_auth/reset/$token')({
  head: ({ matches }) => getPageHead(matches, i18n.t('titles.newPassword')),
  component: ResetPasswordRoute,
})
