import type { FormFieldTextOption } from '@shared/forms'
import { useWorkspace } from '@features/workspaces'
import {
  useAddTaskLinkMutation,
  useStatusesQuery,
  useTasksQuery,
} from '../../queries'
import type { AddTaskLinkFormProps, TaskLinkFormValues } from '../../types'
import { buildTaskLinkFields, toLinkPreview, toTaskKey } from '../../utils'

export function useAddTaskLink({ task, projectKey }: AddTaskLinkFormProps) {
  const { slug } = useWorkspace()

  const { tasks = [] } = useTasksQuery(slug, projectKey)

  const { statuses = [] } = useStatusesQuery(slug, projectKey)

  const { addLink } = useAddTaskLinkMutation(slug, projectKey, task.number)

  const candidates = tasks.filter(({ id }) => id !== task.id)

  const options = candidates.map<FormFieldTextOption>(({ key, title }) => ({
    value: key,
    text: `${key} ${title}`,
  }))

  const create = (values: TaskLinkFormValues) => {
    const targetKey = toTaskKey(values.taskKey)

    const target = candidates.find(({ key }) => key === targetKey)

    const preview = toLinkPreview(target, statuses)

    return addLink({ group: values.group, targetKey, preview })
  }

  return { fields: buildTaskLinkFields(options), create }
}
