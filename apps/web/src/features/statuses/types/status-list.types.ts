import type { Status } from '@atrium/shared'

export interface StatusListProps {
  statuses: readonly Status[]
  isReadOnly: boolean
}
