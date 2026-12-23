import { useTranslation } from 'react-i18next'
import { Skeleton, SkeletonList } from '@atrium/ui'
import { TASK_ATTACHMENTS_SKELETON_ROWS } from '../../constants'

export function TaskAttachmentsSkeleton() {
  const { t } = useTranslation()

  return (
    <SkeletonList
      label={t('tasks.attachments.loading')}
      count={TASK_ATTACHMENTS_SKELETON_ROWS}
    >
      <Skeleton shape="block" />
    </SkeletonList>
  )
}
