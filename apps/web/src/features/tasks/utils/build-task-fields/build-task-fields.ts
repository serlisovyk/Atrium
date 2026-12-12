import type { FormFieldConfig } from '@shared/forms'
import type { TaskFieldsContext, TaskFormValues } from '../../types'
import { buildCreateTaskFields } from '../build-create-task-fields'
import { buildPointsField } from '../build-points-field'

export function buildTaskFields(
  context: TaskFieldsContext,
): readonly FormFieldConfig<TaskFormValues>[] {
  const { statuses, assignees, access, hasPoints, sprintOptions, units } = context
  const { canEdit, canChangeStatus } = access

  const [, ...properties] = buildCreateTaskFields(statuses, assignees, units)

  const sprintField: FormFieldConfig<TaskFormValues> = {
    name: 'sprintId',
    type: 'select',
    label: 'tasks.fields.sprint',
    options: sprintOptions,
  }

  const fields: readonly (FormFieldConfig<TaskFormValues> | undefined)[] = [
    ...properties,
    hasPoints ? buildPointsField() : undefined,
    sprintOptions ? sprintField : undefined,
  ]

  return fields
    .filter((field) => field !== undefined)
    .map((field) => ({
      ...field,
      isDisabled: field.name === 'statusId' ? !canChangeStatus : !canEdit,
    }))
}
