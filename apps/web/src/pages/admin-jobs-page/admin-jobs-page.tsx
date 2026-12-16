import { useTranslation } from 'react-i18next'
import { AdminJobsScreen } from '@features/admin'
import styles from './admin-jobs-page.module.css'

export function AdminJobsPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('admin.jobs.title')}</h1>
      <AdminJobsScreen />
    </div>
  )
}
