import {
  ERROR_CODE,
  PROJECT_KEY_MIN_LENGTH,
  toProjectKey,
  type DeleteProjectRequest,
} from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'
import type { CreateProjectFormValues, UpdateProjectFormValues } from '../types'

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

export const DEFAULT_STATUSES_VALUE = ''

export const CREATE_PROJECT_DEFAULT_VALUES: CreateProjectFormValues = {
  name: '',
  key: '',
  description: '',
  copyStatusesFrom: DEFAULT_STATUSES_VALUE,
}

export const UPDATE_PROJECT_FIELDS: readonly FormFieldConfig<UpdateProjectFormValues>[] =
  [
    {
      name: 'name',
      type: 'text',
      label: 'projects.fields.name',
      autoComplete: 'off',
    },
    {
      name: 'description',
      type: 'text',
      label: 'projects.fields.description',
      autoComplete: 'off',
    },
  ]

export const DELETE_PROJECT_FIELDS: readonly FormFieldConfig<DeleteProjectRequest>[] =
  [
    {
      name: 'key',
      type: 'text',
      label: 'projects.fields.confirmKey',
      autoComplete: 'off',
      normalize: (value) => value.toUpperCase(),
    },
  ]

export const DELETE_PROJECT_DEFAULT_VALUES: DeleteProjectRequest = { key: '' }
