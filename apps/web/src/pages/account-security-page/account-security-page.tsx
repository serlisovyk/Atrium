import { useTranslation } from 'react-i18next'
import { PasswordSection } from '@features/account'
import { DeleteAccountSection, SessionsSection } from '@features/auth'
import styles from './account-security-page.module.css'

export function AccountSecurityPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page} data-content-width="narrow">
      <h1 className={styles.title}>{t('shell.nav.security')}</h1>
      <PasswordSection />
      <SessionsSection />
      <DeleteAccountSection />
    </div>
  )
}
