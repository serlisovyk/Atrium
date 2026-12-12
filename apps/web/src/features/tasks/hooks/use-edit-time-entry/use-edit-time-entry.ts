import { useWorkspace } from '@features/workspaces'
import { useUpdateTimeEntryMutation } from '../../queries'
import type { EditTimeEntryFormProps, TimeEntryFormValues } from '../../types'
import { toTimeEntryRequest } from '../../utils'

export function useEditTimeEntry(props: EditTimeEntryFormProps) {
  const { entry, task, projectKey } = props

  const { slug } = useWorkspace()

  const { updateTimeEntry } = useUpdateTimeEntryMutation(
    slug,
    projectKey,
    task.number,
  )

  const update = (values: TimeEntryFormValues) => {
    return updateTimeEntry({
      entryId: entry.id,
      request: toTimeEntryRequest(values),
    })
  }

  return { update }
}
