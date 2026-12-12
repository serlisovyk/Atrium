import type { Project } from '@atrium/shared'
import type {
  FormFieldConfig,
  FormFieldSelectOption,
  FormFieldTextOption,
} from '@shared/forms'
import { CREATE_PROJECT_FIELDS, DEFAULT_STATUSES_VALUE } from '../../constants'
import type {
  CreateProjectFieldsOptions,
  CreateProjectFormValues,
} from '../../types'

export function buildCreateProjectFields(
  projects: readonly Project[],
  options: CreateProjectFieldsOptions,
): readonly FormFieldConfig<CreateProjectFormValues>[] {
  if (projects.length === 0) return CREATE_PROJECT_FIELDS

  const { archivedLabel, sameAsProject, hintComponent } = options

  const sourceOptions: readonly FormFieldSelectOption[] = [
    { value: DEFAULT_STATUSES_VALUE, label: 'projects.options.defaultStatuses' },
    ...projects.map<FormFieldTextOption>(({ key, name, archivedAt }) => {
      const text = sameAsProject(`${name} (${key})`)

      return {
        value: key,
        text: archivedAt === null ? text : `${text} · ${archivedLabel}`,
      }
    }),
  ]

  return [
    ...CREATE_PROJECT_FIELDS,
    {
      name: 'copyStatusesFrom',
      type: 'select',
      label: 'projects.fields.copyStatusesFrom',
      options: sourceOptions,
      hintComponent,
    },
  ]
}
