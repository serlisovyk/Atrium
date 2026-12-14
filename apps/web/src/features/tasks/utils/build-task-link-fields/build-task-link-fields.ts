import type { FormFieldConfig, FormFieldTextOption } from '@shared/forms'
import { TASK_LINK_GROUP_OPTIONS } from '../../constants'
import type { TaskLinkFormValues } from '../../types'

export function buildTaskLinkFields(
  taskOptions: readonly FormFieldTextOption[],
): FormFieldConfig<TaskLinkFormValues>[] {
  return [
    {
      name: 'group',
      type: 'select',
      label: 'tasks.fields.linkGroup',
      options: TASK_LINK_GROUP_OPTIONS,
    },
    {
      name: 'taskKey',
      type: 'combobox',
      label: 'tasks.fields.linkTask',
      placeholder: 'tasks.fields.linkTaskPlaceholder',
      autoComplete: 'off',
      options: taskOptions,
    },
  ]
}
