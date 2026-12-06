import { useTranslation } from 'react-i18next'
import { AuthCard } from '@features/auth'
import { ROUTES } from '@shared/config'
import styles from './invalid-link-page.module.css'

export function InvalidLinkPage() {
  const { t } = useTranslation()

  return (
    <AuthCard
      title={t('invalidLink.title')}
      footerText={t('auth.rememberedPassword')}
      footerLinkLabel={t('auth.register.toLogin')}
      footerLinkTo={ROUTES.LOGIN}
    >
      <p className={styles.text}>{t('invalidLink.text')}</p>
    </AuthCard>
  )
}
