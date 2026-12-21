import { useTranslation } from 'react-i18next'
import { NotificationSettings } from '@features/notifications'
import styles from './account-notifications-page.module.css'

export function AccountNotificationsPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page} data-content-width="narrow">
      <h1 className={styles.title}>{t('shell.nav.notifications')}</h1>
      <NotificationSettings />
    </div>
  )
}
