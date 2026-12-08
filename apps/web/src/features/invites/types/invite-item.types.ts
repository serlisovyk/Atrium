import type { Invite } from '@atrium/shared'
import type { RowMotion } from '@shared/hooks'

export interface InviteItemProps {
  invite: Invite
  motion?: RowMotion
  onRevoke: (inviteId: string) => void
}
