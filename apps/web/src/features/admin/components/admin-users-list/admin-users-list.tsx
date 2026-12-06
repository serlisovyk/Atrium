import { useSessionQuery } from '@features/auth'
import { AdminUserItem } from '../admin-user-item'
import type { AdminUsersListProps } from '../../types'
import styles from './admin-users-list.module.css'

export function AdminUsersList({ users }: AdminUsersListProps) {
  const { user: sessionUser } = useSessionQuery()

  return (
    <ul className={styles.list}>
      {users.map((user) => (
        <AdminUserItem
          key={user.id}
          user={user}
          isOwn={user.id === sessionUser?.id}
        />
      ))}
    </ul>
  )
}
