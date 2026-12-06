import type { BanUserRequest } from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'

export const BAN_FIELDS: readonly FormFieldConfig<BanUserRequest>[] = [
  {
    name: 'reason',
    type: 'text',
    label: 'admin.fields.reason',
  },
]

export const BAN_DEFAULT_VALUES = { reason: '' }
