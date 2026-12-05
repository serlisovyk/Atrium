import type { Prisma } from '@common/prisma'
import type { INVITE_PREVIEW_SELECT, INVITE_SELECT } from './invites.constants'

export type InviteRow = Prisma.InviteGetPayload<{
  select: typeof INVITE_SELECT
}>

export type InvitePreviewRow = Prisma.InviteGetPayload<{
  select: typeof INVITE_PREVIEW_SELECT
}>
