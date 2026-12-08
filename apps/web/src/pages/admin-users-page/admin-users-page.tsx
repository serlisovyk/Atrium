import { useTranslation } from 'react-i18next'
import { AdminUsersScreen } from '@features/admin'
import styles from './admin-users-page.module.css'

export function AdminUsersPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('admin.users.title')}</h1>
      <AdminUsersScreen />
    </div>
  )
}
