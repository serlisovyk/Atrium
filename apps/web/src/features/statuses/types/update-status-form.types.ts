import type { Status } from '@atrium/shared'

export interface UpdateStatusFormProps {
  status: Status
  onUpdated: () => void
}
