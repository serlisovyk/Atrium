import type { User } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { ADMIN_USER_SELECT } from './users.constants'

export interface NewUser extends Pick<User, 'email' | 'name'> {
  passwordHash: string
}

export type AdminUserRow = Prisma.UserGetPayload<
  SelectQuery<typeof ADMIN_USER_SELECT>
>

export type UserChanges = Partial<Pick<User, 'name' | 'language' | 'theme'>>
