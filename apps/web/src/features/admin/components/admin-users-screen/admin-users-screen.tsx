import { useTranslation } from 'react-i18next'
import { LoadError, SkeletonList } from '@atrium/ui'
import { Pager } from '@shared/components/pager'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { useLastPageRedirect } from '@shared/hooks'
import { useAdminUsersSearch } from '../../hooks'
import { useAdminUsersQuery } from '../../queries'
import { AdminUserItemSkeleton } from '../admin-user-item-skeleton'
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
      {isPending && (
        <SkeletonList label={t('admin.users.loading')} count={SKELETON_LIST_ROWS}>
          <AdminUserItemSkeleton />
        </SkeletonList>
      )}
      {users?.length === 0 && <p>{t('admin.users.empty')}</p>}
      {users && users.length > 0 && (
        <AdminUsersList users={users} searchTerm={searchTerm} page={page} />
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
