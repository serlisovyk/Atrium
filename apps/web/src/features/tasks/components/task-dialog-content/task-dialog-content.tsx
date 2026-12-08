import { useTranslation } from 'react-i18next'
import { LoadError, Skeleton, SkeletonList } from '@atrium/ui'
import { TASK_DIALOG_SKELETON_ROWS } from '../../constants'
import type { TaskDialogContentProps } from '../../types'

export function TaskDialogContent(props: TaskDialogContentProps) {
  const { task, isPending, isFailed, onRetry } = props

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

  if (isPending) {
    return (
      <SkeletonList
        label={t('tasks.dialog.loading')}
        count={TASK_DIALOG_SKELETON_ROWS}
      >
        <Skeleton shape="block" />
      </SkeletonList>
    )
  }

  if (!task) return <p>{t('tasks.dialog.notFound')}</p>

  return <p>{task.title}</p>
}
