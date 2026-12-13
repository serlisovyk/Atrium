import { useTranslation } from 'react-i18next'
import { SkeletonList } from '@atrium/ui'
import { BOARD_SKELETON_COLUMNS } from '../../constants'
import { BoardColumnSkeleton } from '../board-column-skeleton'

export function BoardSkeleton() {
  const { t } = useTranslation()

  return (
    <SkeletonList
      label={t('tasks.loading')}
      count={BOARD_SKELETON_COLUMNS}
      direction="row"
    >
      <BoardColumnSkeleton />
    </SkeletonList>
  )
}
