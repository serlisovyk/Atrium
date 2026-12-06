import { createFileRoute } from '@tanstack/react-router'
import { ResetPasswordPage } from '@pages/reset-password-page'

function ResetPasswordRoute() {
  const { token } = Route.useParams()

  return <ResetPasswordPage token={token} />
}

export const Route = createFileRoute('/_auth/reset/$token')({
  component: ResetPasswordRoute,
})
