import { useTranslation } from 'react-i18next'
import { AuthCard, LoginForm } from '@features/auth'

export function LoginPage() {
  const { t } = useTranslation()

  return (
    <AuthCard
      title={t('auth.login.title')}
      footerText={t('auth.login.noAccount')}
      footerLinkLabel={t('auth.login.toRegister')}
      footerLinkTo="/register"
    >
      <LoginForm />
    </AuthCard>
  )
}
