import type { User } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { ADMIN_USER_SELECT, USER_SUMMARY_SELECT } from './users.constants'

export interface NewUser extends Pick<User, 'email' | 'name'> {
  passwordHash: string
}

export type AdminUserRow = Prisma.UserGetPayload<
  SelectQuery<typeof ADMIN_USER_SELECT>
>

export type UserSummaryRow = Prisma.UserGetPayload<
  SelectQuery<typeof USER_SUMMARY_SELECT>
>

export interface AdminUserPage {
  rows: AdminUserRow[]
  total: number
}

export type UserChanges = Partial<Pick<User, 'name' | 'language' | 'theme'>>

export interface UserBanChanges {
  bannedAt: Date | null
  banReason: string | null
}
