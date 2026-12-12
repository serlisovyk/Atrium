import type { FormFieldConfig } from '@shared/forms'
import type { SprintFormValues, StartSprintFormValues } from '../types'

export const SPRINT_FORM_FIELDS: readonly FormFieldConfig<SprintFormValues>[] = [
  {
    name: 'name',
    type: 'text',
    label: 'sprints.fields.name',
    autoComplete: 'off',
  },
  {
    name: 'goal',
    type: 'text',
    label: 'sprints.fields.goal',
    autoComplete: 'off',
  },
  { name: 'startDate', type: 'date', label: 'sprints.fields.startDate' },
  { name: 'endDate', type: 'date', label: 'sprints.fields.endDate' },
]

export const CREATE_SPRINT_DEFAULT_VALUES: SprintFormValues = {
  name: '',
  goal: '',
  startDate: '',
  endDate: '',
}

export const START_SPRINT_FORM_FIELDS: readonly FormFieldConfig<StartSprintFormValues>[] =
  [
    {
      name: 'goal',
      type: 'text',
      label: 'sprints.fields.goal',
      autoComplete: 'off',
    },
    { name: 'startDate', type: 'date', label: 'sprints.fields.startDate' },
    { name: 'endDate', type: 'date', label: 'sprints.fields.endDate' },
  ]

export const VELOCITY_AVERAGE_SPRINTS = 3

export const BURNDOWN_STORAGE_PREFIX = 'atrium.burndown'
