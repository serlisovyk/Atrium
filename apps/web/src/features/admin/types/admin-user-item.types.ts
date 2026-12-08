import type { AdminUser } from '@atrium/shared'
import type { RowMotion } from '@shared/hooks'

export interface AdminUserItemProps {
  user: AdminUser
  isOwn: boolean
  searchTerm?: string
  motion?: RowMotion
}
