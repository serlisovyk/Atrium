import { useWorkspace } from '@features/workspaces'
import { useCreateTimeEntryMutation } from '../../queries'
import type { TimeEntryFormProps, TimeEntryFormValues } from '../../types'
import { toTimeEntryRequest } from '../../utils'

export function useCreateTimeEntry(props: TimeEntryFormProps) {
  const { task, projectKey } = props

  const { slug } = useWorkspace()

  const { createTimeEntry } = useCreateTimeEntryMutation(
    slug,
    projectKey,
    task.number,
  )

  const create = (values: TimeEntryFormValues) => {
    return createTimeEntry(toTimeEntryRequest(values))
  }

  return { create }
}
