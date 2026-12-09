import type { Label } from '@atrium/shared'

export interface LabelListProps {
  labels: readonly Label[]
  isReadOnly: boolean
}
