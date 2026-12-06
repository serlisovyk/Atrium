import { useTranslation } from 'react-i18next'
import { Button, Spinner } from '@atrium/ui'
import { AuthCard } from '@features/auth'
import { ROUTES } from '@shared/config'
import { useResetLinkQuery } from '../../queries'
import { ResetPasswordForm } from '../reset-password-form'
import type { ResetPasswordScreenProps } from '../../types'
import styles from './reset-password-screen.module.css'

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
        <div className={styles.error}>
          <p role="alert">{t('passwordReset.loadError')}</p>
          <Button variant="secondary" onClick={() => void refetch()}>
            {t('passwordReset.retry')}
          </Button>
        </div>
      )}
      {isReady && <ResetPasswordForm token={token} />}
    </AuthCard>
  )
}
