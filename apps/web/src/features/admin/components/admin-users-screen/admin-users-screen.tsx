import { useTranslation } from 'react-i18next'
import { LoadError, Spinner } from '@atrium/ui'
import { Pager } from '@shared/components/pager'
import { useLastPageRedirect } from '@shared/hooks'
import { useAdminUsersSearch } from '../../hooks'
import { useAdminUsersQuery } from '../../queries'
import { AdminUsersList } from '../admin-users-list'
import { AdminUsersSearch } from '../admin-users-search'
import styles from './admin-users-screen.module.css'

export function AdminUsersScreen() {
  const { t } = useTranslation()

  const { searchTerm, page, search, changePage, replacePage } = useAdminUsersSearch()

  const { users, total, pageSize, isPending, isError, isSettled, refetch } =
    useAdminUsersQuery({ searchTerm, page })

  const pageCount = Math.ceil((total ?? 0) / (pageSize ?? 1))

  useLastPageRedirect({ page, pageCount, isSettled, replacePage })

  return (
    <div className={styles.screen}>
      <AdminUsersSearch searchTerm={searchTerm} onSearch={search} />
      {isPending && <Spinner label={t('admin.users.loading')} />}
      {users?.length === 0 && <p>{t('admin.users.empty')}</p>}
      {users && users.length > 0 && (
        <AdminUsersList users={users} searchTerm={searchTerm} />
      )}
      {isError && !users && (
        <LoadError
          message={t('admin.users.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
      <Pager page={page} pageCount={pageCount} onPageChange={changePage} />
    </div>
  )
}
