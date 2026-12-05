import { useTranslation } from 'react-i18next'
import { AuthCard } from '../auth-card'
import { LoginForm } from '../login-form'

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
