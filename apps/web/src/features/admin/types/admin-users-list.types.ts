import type { AdminUser } from '@atrium/shared'

export interface AdminUsersListProps {
  users: readonly AdminUser[]
  searchTerm?: string
  page: number
}
