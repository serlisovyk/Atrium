import { useProject } from '@features/projects'
import { useWorkspace } from '@features/workspaces'
import { useUpdateStatusMutation } from '../../queries'
import type { StatusFormValues } from '../../types'

export function useUpdateStatus(statusId: string) {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const { updateStatus } = useUpdateStatusMutation(slug, key)

  const update = (values: StatusFormValues) => {
    return updateStatus({ statusId, request: values })
  }

  return { update }
}
