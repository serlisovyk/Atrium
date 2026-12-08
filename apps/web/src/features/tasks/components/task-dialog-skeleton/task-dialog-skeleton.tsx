import { useTranslation } from 'react-i18next'
import { Skeleton, SkeletonList } from '@atrium/ui'
import { TASK_DIALOG_SKELETON_ROWS } from '../../constants'

export function TaskDialogSkeleton() {
  const { t } = useTranslation()

  return (
    <SkeletonList
      label={t('tasks.dialog.loading')}
      count={TASK_DIALOG_SKELETON_ROWS}
    >
      <Skeleton shape="block" />
    </SkeletonList>
  )
}
