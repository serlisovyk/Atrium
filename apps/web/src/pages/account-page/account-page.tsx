import { useTranslation } from 'react-i18next'
import { ProfileSection } from '@features/account'
import { PreferencesSection } from '@features/preferences'
import { PrivacyLink } from '@shared/components/privacy-link'
import styles from './account-page.module.css'

export function AccountPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page} data-content-width="narrow">
      <h1 className={styles.title}>{t('shell.nav.general')}</h1>
      <ProfileSection />
      <PreferencesSection />
      <p>
        <PrivacyLink />
      </p>
    </div>
  )
}
