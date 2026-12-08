import { useTranslation } from 'react-i18next'
import { LoadError, Spinner } from '@atrium/ui'
import { useDeleteStatusOptions } from '../../hooks'
import type { DeleteStatusDialogContentProps } from '../../types'
import { DeleteStatusForm } from '../delete-status-form'

export function DeleteStatusDialogContent({
  status,
  onDeleted,
}: DeleteStatusDialogContentProps) {
  const { t } = useTranslation()

  const { targets, taskCount, isPending, isFailed, refetch } =
    useDeleteStatusOptions(status.id)

  if (isFailed) {
    return (
      <LoadError
        message={t('statuses.delete.loadError')}
        retryLabel={t('common.retry')}
        onRetry={refetch}
      />
    )
  }

  if (isPending) return <Spinner label={t('statuses.delete.loading')} />

  return (
    <DeleteStatusForm
      status={status}
      targets={targets}
      taskCount={taskCount}
      onDeleted={onDeleted}
    />
  )
}
