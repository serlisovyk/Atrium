import type { AdminUser } from '@atrium/shared'

export interface AdminUserItemProps {
  user: AdminUser
  isOwn: boolean
  searchTerm?: string
}
