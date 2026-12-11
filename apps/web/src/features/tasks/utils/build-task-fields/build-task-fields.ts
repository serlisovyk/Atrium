import type { FormFieldConfig } from '@shared/forms'
import { TASK_POINTS_OPTIONS } from '../../constants'
import type { TaskFieldsContext, TaskFormValues } from '../../types'
import { buildCreateTaskFields } from '../build-create-task-fields'

export function buildTaskFields(
  context: TaskFieldsContext,
): readonly FormFieldConfig<TaskFormValues>[] {
  const { statuses, assignees, access, hasPoints, sprintOptions } = context
  const { canEdit, canChangeStatus } = access

  const [title, ...properties] = buildCreateTaskFields(statuses, assignees)

  const pointsField: FormFieldConfig<TaskFormValues> = {
    name: 'points',
    type: 'select',
    label: 'tasks.fields.points',
    options: TASK_POINTS_OPTIONS,
  }

  const sprintField: FormFieldConfig<TaskFormValues> = {
    name: 'sprintId',
    type: 'select',
    label: 'tasks.fields.sprint',
    options: sprintOptions,
  }

  const fields: readonly (FormFieldConfig<TaskFormValues> | undefined)[] = [
    title,
    {
      name: 'description',
      type: 'markdown',
      label: 'tasks.fields.description',
    },
    ...properties,
    hasPoints ? pointsField : undefined,
    sprintOptions ? sprintField : undefined,
  ]

  return fields
    .filter((field) => field !== undefined)
    .map((field) => ({
      ...field,
      isDisabled: field.name === 'statusId' ? !canChangeStatus : !canEdit,
    }))
}
