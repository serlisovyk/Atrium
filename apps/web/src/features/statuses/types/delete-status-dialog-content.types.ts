import type { Status } from '@atrium/shared'

export interface DeleteStatusDialogContentProps {
  status: Status
  onDeleted: () => void
}
