import type { Prisma, SelectQuery } from '@common/prisma'
import type { MEMBER_SELECT } from './members.constants'

export type MemberRow = Prisma.MembershipGetPayload<
  SelectQuery<typeof MEMBER_SELECT>
>
