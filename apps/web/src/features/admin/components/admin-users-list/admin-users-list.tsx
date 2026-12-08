import { useRowMotion } from '@shared/hooks'
import { useSessionQuery } from '@features/auth'
import { AdminUserItem } from '../admin-user-item'
import type { AdminUsersListProps } from '../../types'
import styles from './admin-users-list.module.css'

export function AdminUsersList({ users, searchTerm, page }: AdminUsersListProps) {
  const { user: sessionUser } = useSessionQuery()

  const userIds = users.map(({ id }) => id)

  const { getRowMotion } = useRowMotion({
    ids: userIds,
    scope: `${searchTerm ?? ''}:${page}`,
  })

  return (
    <ul className={styles.list}>
      {users.map((user) => (
        <AdminUserItem
          key={user.id}
          user={user}
          isOwn={user.id === sessionUser?.id}
          searchTerm={searchTerm}
          motion={getRowMotion(user.id)}
        />
      ))}
    </ul>
  )
}
