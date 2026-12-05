import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { PasswordSection, ProfileSection } from '@features/account'
import { SessionsSection } from '@features/auth'
import { PreferencesSection } from '@features/preferences'
import { ROUTES } from '@shared/config'
import styles from './account-page.module.css'

export function AccountPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <h1 className={styles.title}>{t('account.title')}</h1>
        <Link to={ROUTES.HOME} className={styles.link}>
          {t('account.home')}
        </Link>
      </div>
      <ProfileSection />
      <PreferencesSection />
      <PasswordSection />
      <SessionsSection />
    </div>
  )
}
