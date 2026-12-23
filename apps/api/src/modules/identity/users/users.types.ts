import type { User } from '@atrium/shared'
import type { WithAvatarUrl } from '@modules/platform/files/avatars'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  ADMIN_USER_SELECT,
  PUBLIC_USER_SELECT,
  USER_CREDENTIALS_SELECT,
  USER_SUMMARY_SELECT,
} from './users.constants'

export interface NewUser extends Pick<User, 'email' | 'name'> {
  passwordHash: string | null
}

export interface PasswordHolder {
  passwordHash: string | null
}

export type UserChanges = Partial<Omit<User, 'id' | 'email' | 'avatarUrl'>>

export interface UserBanChanges {
  bannedAt: Date | null
  banReason: string | null
}

export type AdminUserRow = Prisma.UserGetPayload<
  SelectQuery<typeof ADMIN_USER_SELECT>
>

export type AdminAccount = WithAvatarUrl<AdminUserRow>

export type PublicUserRow = Prisma.UserGetPayload<
  SelectQuery<typeof PUBLIC_USER_SELECT>
>

export type UserCredentialsRow = Prisma.UserGetPayload<
  SelectQuery<typeof USER_CREDENTIALS_SELECT>
>

export type UserCredentialsRecord = WithAvatarUrl<UserCredentialsRow>

export interface UserCredentials {
  user: User
  passwordHash: string | null
  isBanned: boolean
}

export type UserSummaryRow = Prisma.UserGetPayload<
  SelectQuery<typeof USER_SUMMARY_SELECT>
>

export type UserSummary = WithAvatarUrl<UserSummaryRow>

export interface AdminUserPage {
  rows: AdminUserRow[]
  total: number
}

export interface AdminAccountPage {
  rows: AdminAccount[]
  total: number
}

export interface LockedAvatar {
  avatarFileId: string | null
}
