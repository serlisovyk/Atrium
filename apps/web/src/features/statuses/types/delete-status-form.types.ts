import type { Status } from '@atrium/shared'

export interface DeleteStatusFormProps {
  status: Status
  targets: readonly Status[]
  taskCount: number
  onDeleted: () => void
}
