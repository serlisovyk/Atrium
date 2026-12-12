import type { Label } from '@atrium/shared'
import type { FormFieldTextOption } from '@shared/forms'

export function toLabelOptions(labels: readonly Label[]) {
  return labels.map<FormFieldTextOption>(({ id, name, color }) => ({
    value: id,
    text: name,
    color,
  }))
}
