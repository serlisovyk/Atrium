import { useWorkspace } from '@features/workspaces'
import { TASK_EDITOR_ROLES } from '../../constants'

export function useCanCreateTask() {
  const { role } = useWorkspace()

  return TASK_EDITOR_ROLES.includes(role)
}
