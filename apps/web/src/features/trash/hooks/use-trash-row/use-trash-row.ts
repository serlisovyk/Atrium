import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ERROR_CODE } from '@atrium/shared'
import { useSessionQuery } from '@features/auth'
import { useProject } from '@features/projects'
import { useRestoreTaskMutation } from '@features/tasks'
import { useWorkspace } from '@features/workspaces'
import { usePurgeTaskMutation } from '../../queries'
import type { TrashRowProps } from '../../types'
import { canPurgeTrash, canRestoreTrashedTask, getDaysUntilPurge } from '../../utils'

export function useTrashRow({ task, projectKey }: TrashRowProps) {
  const { t } = useTranslation()

  const [now] = useState(() => Date.now())

  const { slug, role } = useWorkspace()

  const { user } = useSessionQuery()

  const { archivedAt } = useProject()

  const { restoreTask, isPending, isError, errorCode } = useRestoreTaskMutation(
    slug,
    projectKey,
  )

  const { purgeTask, isError: isPurgeFailed } = usePurgeTaskMutation(
    slug,
    projectKey,
  )

  const daysUntilPurge = getDaysUntilPurge(task.purgeAt, now)

  const canRestore = canRestoreTrashedTask(role, user?.id, task, archivedAt !== null)

  const canPurge = canPurgeTrash(role)

  const isParentMissing =
    errorCode === ERROR_CODE.PARENT_IN_TRASH && task.parentKey !== null

  const parentKey = task.parentKey ?? ''

  const restoreError = isParentMissing
    ? t('trash.restore.parentInTrash', { key: parentKey })
    : t('trash.restore.error')

  const purgeError = isPurgeFailed ? t('trash.purge.error') : undefined

  const errorMessage = isError ? restoreError : purgeError

  const restore = () => {
    restoreTask(task.number).catch(() => undefined)
  }

  return {
    canRestore,
    canPurge,
    isRestoring: isPending,
    daysUntilPurge,
    errorMessage,
    restore,
    purge: () => purgeTask(task.number),
  }
}
