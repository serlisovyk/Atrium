import { useSessionQuery } from '@features/auth'
import { useWorkspace } from '@features/workspaces'
import { useTimerQuery } from '../../queries'
import type { TaskTimeProps } from '../../types'
import { getTimeAccess } from '../../utils'

export function useTaskTimerButton(props: TaskTimeProps) {
  const { task, isArchived } = props

  const { role } = useWorkspace()

  const { user } = useSessionQuery()

  const { timer } = useTimerQuery()

  const canLog = getTimeAccess(role, user?.id, task, isArchived)

  const runningTimer = timer?.task.id === task.id ? timer : undefined

  return { canLog, runningTimer }
}
