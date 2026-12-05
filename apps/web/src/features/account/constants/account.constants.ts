import type { FormFieldConfig } from '@shared/forms'
import type { ProfileValues } from '../types'

export const PROFILE_FIELDS: readonly FormFieldConfig<ProfileValues>[] = [
  {
    name: 'name',
    type: 'text',
    label: 'account.fields.name',
    autoComplete: 'name',
  },
]
