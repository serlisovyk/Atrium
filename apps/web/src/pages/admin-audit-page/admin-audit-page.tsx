import { useTranslation } from 'react-i18next'
import { AccountAuditScreen } from '@features/audit'
import styles from './admin-audit-page.module.css'

export function AdminAuditPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('admin.audit.title')}</h1>
      <AccountAuditScreen />
    </div>
  )
}
