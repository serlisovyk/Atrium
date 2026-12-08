import type { Member } from '@atrium/shared'

export interface AvailableGuestListProps {
  guests: readonly Member[]
  hasWorkspaceGuests: boolean
  isPending: boolean
  onAdd: (userId: string) => void
}
