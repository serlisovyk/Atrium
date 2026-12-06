import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { AccountAuditScreen } from '@features/audit'
import { ROUTES } from '@shared/config'
import styles from './admin-audit-page.module.css'

export function AdminAuditPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <h1 className={styles.title}>{t('admin.audit.title')}</h1>
        <div className={styles.links}>
          <Link to={ROUTES.ADMIN_USERS} className={styles.link}>
            {t('admin.users.title')}
          </Link>
          <Link to={ROUTES.HOME} className={styles.link}>
            {t('account.home')}
          </Link>
        </div>
      </div>
      <AccountAuditScreen />
    </div>
  )
}
