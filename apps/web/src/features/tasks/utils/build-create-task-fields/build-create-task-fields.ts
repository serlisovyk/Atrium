import { TASK_ESTIMATE_STEP_MINUTES, type Member, type Status } from '@atrium/shared'
import type {
  FormFieldConfig,
  FormFieldSelectOption,
  FormFieldTextOption,
} from '@shared/forms'
import { TASK_PRIORITY_OPTIONS, UNASSIGNED_VALUE } from '../../constants'
import type { CreateTaskFormValues } from '../../types'

export function buildCreateTaskFields(
  statuses: readonly Status[],
  assignees: readonly Member[],
): readonly FormFieldConfig<CreateTaskFormValues>[] {
  const statusOptions = statuses.map<FormFieldTextOption>(({ id, name }) => ({
    value: id,
    text: name,
  }))

  const assigneeOptions: readonly FormFieldSelectOption[] = [
    { value: UNASSIGNED_VALUE, label: 'tasks.options.unassigned' },
    ...assignees.map<FormFieldTextOption>(({ userId, name }) => ({
      value: userId,
      text: name,
    })),
  ]

  return [
    {
      name: 'title',
      type: 'text',
      label: 'tasks.fields.title',
      autoComplete: 'off',
    },
    {
      name: 'statusId',
      type: 'select',
      label: 'tasks.fields.status',
      options: statusOptions,
    },
    {
      name: 'assigneeId',
      type: 'select',
      label: 'tasks.fields.assignee',
      options: assigneeOptions,
    },
    {
      name: 'priority',
      type: 'select',
      label: 'tasks.fields.priority',
      options: TASK_PRIORITY_OPTIONS,
    },
    { name: 'dueDate', type: 'date', label: 'tasks.fields.dueDate' },
    {
      name: 'estimate',
      type: 'text',
      label: 'tasks.fields.estimate',
      hint: {
        key: 'tasks.create.estimateHint',
        values: { min: TASK_ESTIMATE_STEP_MINUTES },
      },
      autoComplete: 'off',
    },
  ]
}
