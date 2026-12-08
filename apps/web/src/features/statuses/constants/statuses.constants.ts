import { STATUS_CATEGORY, STATUS_COLOR, type StatusCategory } from '@atrium/shared'
import type {
  FormFieldConfig,
  FormFieldOption,
  FormFieldOptionKey,
} from '@shared/forms'
import type { StatusFormValues } from '../types'

export const STATUS_CATEGORY_LABELS: Readonly<
  Record<StatusCategory, FormFieldOptionKey>
> = {
  backlog: 'statuses.options.category.backlog',
  unstarted: 'statuses.options.category.unstarted',
  started: 'statuses.options.category.started',
  done: 'statuses.options.category.done',
  canceled: 'statuses.options.category.canceled',
}

export const STATUS_COLOR_OPTIONS = Object.values(STATUS_COLOR).map<FormFieldOption>(
  (color) => ({ value: color, label: `statuses.options.color.${color}` }),
)

export const STATUS_CATEGORY_OPTIONS = Object.values(
  STATUS_CATEGORY,
).map<FormFieldOption>((category) => ({
  value: category,
  label: STATUS_CATEGORY_LABELS[category],
}))

export const STATUS_FORM_FIELDS: readonly FormFieldConfig<StatusFormValues>[] = [
  {
    name: 'name',
    type: 'text',
    label: 'statuses.fields.name',
    autoComplete: 'off',
  },
  {
    name: 'color',
    type: 'select',
    label: 'statuses.fields.color',
    options: STATUS_COLOR_OPTIONS,
  },
  {
    name: 'category',
    type: 'select',
    label: 'statuses.fields.category',
    options: STATUS_CATEGORY_OPTIONS,
  },
]

export const CREATE_STATUS_DEFAULT_VALUES: StatusFormValues = {
  name: '',
  color: STATUS_COLOR.GRAY,
  category: STATUS_CATEGORY.STARTED,
}
