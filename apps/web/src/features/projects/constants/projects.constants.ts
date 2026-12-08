import { ERROR_CODE, PROJECT_KEY_MIN_LENGTH, toProjectKey } from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'
import type { CreateProjectFormValues } from '../types'

export const MISSING_PROJECT_ERROR_CODES: readonly string[] = [
  ERROR_CODE.NOT_FOUND,
  ERROR_CODE.VALIDATION_FAILED,
]

export const CREATE_PROJECT_FIELDS: readonly FormFieldConfig<CreateProjectFormValues>[] =
  [
    {
      name: 'name',
      type: 'text',
      label: 'projects.fields.name',
      autoComplete: 'off',
    },
    {
      name: 'key',
      type: 'text',
      label: 'projects.fields.key',
      hint: {
        key: 'projects.create.keyHint',
        values: { min: PROJECT_KEY_MIN_LENGTH },
      },
      autoComplete: 'off',
      normalize: (value) => value.toUpperCase(),
      suggestFrom: { name: 'name', derive: toProjectKey },
    },
    {
      name: 'description',
      type: 'text',
      label: 'projects.fields.description',
      autoComplete: 'off',
    },
  ]

export const CREATE_PROJECT_DEFAULT_VALUES: CreateProjectFormValues = {
  name: '',
  key: '',
  description: '',
}
