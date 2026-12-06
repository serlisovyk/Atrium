import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import type { AdminUsersPagerProps } from '../../types'
import styles from './admin-users-pager.module.css'

export function AdminUsersPager(props: AdminUsersPagerProps) {
  const { page, pageCount, onPageChange } = props

  const { t } = useTranslation()

  if (pageCount <= 1) return null

  return (
    <nav aria-label={t('admin.users.pager.label')} className={styles.pager}>
      <Button
        variant="secondary"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        {t('admin.users.pager.previous')}
      </Button>
      <p>{t('admin.users.pager.status', { page, total: pageCount })}</p>
      <Button
        variant="secondary"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
      >
        {t('admin.users.pager.next')}
      </Button>
    </nav>
  )
}
