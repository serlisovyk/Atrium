import type { Project } from '@atrium/shared'
import type {
  FormFieldConfig,
  FormFieldSelectOption,
  FormFieldTextOption,
} from '@shared/forms'
import { CREATE_PROJECT_FIELDS, DEFAULT_STATUSES_VALUE } from '../../constants'
import type { CreateProjectFormValues } from '../../types'

export function buildCreateProjectFields(
  projects: readonly Project[],
  archivedLabel: string,
): readonly FormFieldConfig<CreateProjectFormValues>[] {
  if (projects.length === 0) return CREATE_PROJECT_FIELDS

  const sourceOptions: readonly FormFieldSelectOption[] = [
    { value: DEFAULT_STATUSES_VALUE, label: 'projects.options.defaultStatuses' },
    ...projects.map<FormFieldTextOption>(({ key, name, archivedAt }) => ({
      value: key,
      text:
        archivedAt === null
          ? `${name} (${key})`
          : `${name} (${key}) · ${archivedLabel}`,
    })),
  ]

  return [
    ...CREATE_PROJECT_FIELDS,
    {
      name: 'copyStatusesFrom',
      type: 'select',
      label: 'projects.fields.copyStatusesFrom',
      options: sourceOptions,
    },
  ]
}
