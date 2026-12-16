import { useEffect } from 'react'
import { useSessionQuery } from '@features/auth'
import { recordRecentTask } from '@shared/recent-tasks'
import type { RecordRecentTaskTarget } from '../../types'

export function useRecordRecentTask(target: RecordRecentTaskTarget) {
  const { workspaceSlug, projectKey, number, title } = target

  const { user } = useSessionQuery()

  const userId = user?.id

  useEffect(() => {
    if (!userId || number === undefined || title === undefined) return

    recordRecentTask(userId, { workspaceSlug, projectKey, number, title })
  }, [userId, workspaceSlug, projectKey, number, title])
}
