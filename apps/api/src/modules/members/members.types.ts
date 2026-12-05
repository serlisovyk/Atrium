import type { Prisma } from '@common/prisma'
import type { MEMBER_SELECT } from './members.constants'

export type MemberRow = Prisma.MembershipGetPayload<{
  select: typeof MEMBER_SELECT
}>
