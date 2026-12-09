import type { Label } from '@atrium/shared'

export interface UpdateLabelFormProps {
  label: Label
  onUpdated: () => void
}
