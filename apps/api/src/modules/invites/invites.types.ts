import type { Prisma } from '@common/prisma'
import type { INVITE_SELECT } from './invites.constants'

export type InviteRow = Prisma.InviteGetPayload<{
  select: typeof INVITE_SELECT
}>
