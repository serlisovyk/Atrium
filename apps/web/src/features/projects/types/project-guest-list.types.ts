import type { ProjectGuest } from '@atrium/shared'

export interface ProjectGuestListProps {
  guests: readonly ProjectGuest[]
  isPending: boolean
  onRemove: (userId: string) => void
}
