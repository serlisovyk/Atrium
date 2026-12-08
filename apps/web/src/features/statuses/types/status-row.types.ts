import type { Status } from '@atrium/shared'

export interface StatusRowProps {
  status: Status
  isReadOnly: boolean
  isFirst: boolean
  isLast: boolean
  onMoveUp: () => void
  onMoveDown: () => void
}
