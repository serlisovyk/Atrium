import { useTranslation } from 'react-i18next'
import { AuthCard } from '../auth-card'
import { RegisterForm } from '../register-form'

export function RegisterPage() {
  const { t } = useTranslation()

  return (
    <AuthCard
      title={t('auth.register.title')}
      footerText={t('auth.register.hasAccount')}
      footerLinkLabel={t('auth.register.toLogin')}
      footerLinkTo="/login"
    >
      <RegisterForm />
    </AuthCard>
  )
}
