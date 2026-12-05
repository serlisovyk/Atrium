import type { Invite } from '@atrium/shared'

export interface InviteItemProps {
  invite: Invite
  onRevoke: (inviteId: string) => void
}
