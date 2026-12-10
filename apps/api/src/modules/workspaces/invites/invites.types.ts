import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  INVITE_MEMBER_PREVIEW_SELECT,
  INVITE_PREVIEW_SELECT,
  INVITE_SELECT,
} from './invites.constants'

export type InviteRow = Prisma.InviteGetPayload<SelectQuery<typeof INVITE_SELECT>>

export type InvitePreviewRow = Prisma.InviteGetPayload<
  SelectQuery<typeof INVITE_PREVIEW_SELECT>
>

export type InviteMemberPreviewRow = Prisma.InviteGetPayload<
  SelectQuery<typeof INVITE_MEMBER_PREVIEW_SELECT>
>
