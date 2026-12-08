import { useProject } from '@features/projects'
import { useWorkspace } from '@features/workspaces'
import { useDeleteStatusMutation } from '../../queries'
import type { DeleteStatusFormValues } from '../../types'

export function useDeleteStatus(statusId: string, hasTasks: boolean) {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const { deleteStatus } = useDeleteStatusMutation(slug, key)

  const remove = ({ moveTo }: DeleteStatusFormValues) => {
    return deleteStatus({ statusId, moveTo: hasTasks ? moveTo : undefined })
  }

  return { remove }
}
