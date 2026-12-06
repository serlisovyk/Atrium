import { ResetPasswordScreen } from '@features/password-reset'
import { InvalidLinkPage } from '@pages/invalid-link-page'
import type { ResetPasswordPageProps } from '../types'

export function ResetPasswordPage({ token }: ResetPasswordPageProps) {
  return (
    <ResetPasswordScreen
      token={token}
      invalidLink={<InvalidLinkPage hasLoginLink />}
    />
  )
}
