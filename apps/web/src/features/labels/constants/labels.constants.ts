import { STATUS_COLOR } from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'
import { STATUS_COLOR_OPTIONS } from '@features/statuses'
import type { LabelFormValues } from '../types'

export const LABEL_FORM_FIELDS: readonly FormFieldConfig<LabelFormValues>[] = [
  {
    name: 'name',
    type: 'text',
    label: 'labels.fields.name',
    autoComplete: 'off',
  },
  {
    name: 'color',
    type: 'select',
    label: 'labels.fields.color',
    options: STATUS_COLOR_OPTIONS,
  },
]

export const CREATE_LABEL_DEFAULT_VALUES: LabelFormValues = {
  name: '',
  color: STATUS_COLOR.GRAY,
}

export const LABEL_PALETTE = Object.values(STATUS_COLOR)
