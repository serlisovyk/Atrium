import { useTranslation } from 'react-i18next'
import { AuthCard, RegisterForm } from '@features/auth'
import { ROUTES } from '@shared/config'

export function RegisterPage() {
  const { t } = useTranslation()

  return (
    <AuthCard
      title={t('auth.register.title')}
      footerText={t('auth.register.hasAccount')}
      footerLinkLabel={t('auth.register.toLogin')}
      footerLinkTo={ROUTES.LOGIN}
    >
      <RegisterForm />
    </AuthCard>
  )
}
