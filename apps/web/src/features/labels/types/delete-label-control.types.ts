import type { Label } from '@atrium/shared'

export interface DeleteLabelControlProps {
  label: Label
  onDelete: () => void
}
