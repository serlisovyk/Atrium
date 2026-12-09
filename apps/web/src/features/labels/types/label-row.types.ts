import type { Label } from '@atrium/shared'

export interface LabelRowProps {
  label: Label
  isReadOnly: boolean
  onDelete: () => void
}
