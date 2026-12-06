import { useTranslation } from 'react-i18next'
import { LoadError, Spinner } from '@atrium/ui'
import { AuthCard } from '@features/auth'
import { ROUTES } from '@shared/config'
import { useResetLinkQuery } from '../../queries'
import { ResetPasswordForm } from '../reset-password-form'
import type { ResetPasswordScreenProps } from '../../types'

export function ResetPasswordScreen({
  token,
  invalidLink,
}: ResetPasswordScreenProps) {
  const { t } = useTranslation()

  const { isPending, isInvalid, isError, refetch } = useResetLinkQuery(token)

  if (isInvalid) return invalidLink

  const isReady = !isPending && !isError

  return (
    <AuthCard
      title={t('passwordReset.title')}
      footerText={t('auth.rememberedPassword')}
      footerLinkLabel={t('auth.register.toLogin')}
      footerLinkTo={ROUTES.LOGIN}
    >
      {isPending && <Spinner label={t('passwordReset.loading')} />}
      {isError && (
        <LoadError
          message={t('passwordReset.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
      {isReady && <ResetPasswordForm token={token} />}
    </AuthCard>
  )
}
