import { useTranslation } from 'react-i18next'
import { AuthCard, LoginForm, LoginNotice } from '@features/auth'
import { ROUTES } from '@shared/config'

export function LoginPage() {
  const { t } = useTranslation()

  return (
    <AuthCard
      title={t('auth.login.title')}
      footerText={t('auth.login.noAccount')}
      footerLinkLabel={t('auth.login.toRegister')}
      footerLinkTo={ROUTES.REGISTER}
    >
      <LoginNotice />
      <LoginForm />
    </AuthCard>
  )
}
