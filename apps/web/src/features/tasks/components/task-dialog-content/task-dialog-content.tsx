import { useTranslation } from 'react-i18next'
import { LoadError } from '@atrium/ui'
import type { TaskDialogContentProps } from '../../types'
import { TaskDetails } from '../task-details'
import { TaskDialogSkeleton } from '../task-dialog-skeleton'

export function TaskDialogContent(props: TaskDialogContentProps) {
  const { task, projectKey, isArchived, isPending, isFailed, onRetry } = props

  const { t } = useTranslation()

  if (isFailed) {
    return (
      <LoadError
        message={t('tasks.loadError')}
        retryLabel={t('common.retry')}
        onRetry={onRetry}
      />
    )
  }

  if (isPending) return <TaskDialogSkeleton />

  if (!task) return <p>{t('tasks.dialog.notFound')}</p>

  return <TaskDetails task={task} projectKey={projectKey} isArchived={isArchived} />
}
