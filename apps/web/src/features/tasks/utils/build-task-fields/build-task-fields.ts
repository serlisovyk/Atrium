import type { Member, Status } from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'
import type { TaskAccess, TaskFormValues } from '../../types'
import { buildCreateTaskFields } from '../build-create-task-fields'

export function buildTaskFields(
  statuses: readonly Status[],
  assignees: readonly Member[],
  { canEdit, canChangeStatus }: TaskAccess,
): readonly FormFieldConfig<TaskFormValues>[] {
  const [title, ...properties] = buildCreateTaskFields(statuses, assignees)

  const fields: readonly (FormFieldConfig<TaskFormValues> | undefined)[] = [
    title,
    {
      name: 'description',
      type: 'markdown',
      label: 'tasks.fields.description',
    },
    ...properties,
  ]

  return fields
    .filter((field) => field !== undefined)
    .map((field) => ({
      ...field,
      isDisabled: field.name === 'statusId' ? !canChangeStatus : !canEdit,
    }))
}
