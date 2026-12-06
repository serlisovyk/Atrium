import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { AdminUsersScreen } from '@features/admin'
import { ROUTES } from '@shared/config'
import styles from './admin-users-page.module.css'

export function AdminUsersPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <h1 className={styles.title}>{t('admin.users.title')}</h1>
        <Link to={ROUTES.HOME} className={styles.link}>
          {t('account.home')}
        </Link>
      </div>
      <AdminUsersScreen />
    </div>
  )
}
