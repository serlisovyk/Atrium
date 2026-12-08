import { useTranslation } from 'react-i18next'
import { ProfileSection } from '@features/account'
import { PreferencesSection } from '@features/preferences'
import styles from './account-page.module.css'

export function AccountPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page} data-content-width="narrow">
      <h1 className={styles.title}>{t('shell.nav.general')}</h1>
      <ProfileSection />
      <PreferencesSection />
    </div>
  )
}
