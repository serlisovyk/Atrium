import { useTranslation } from 'react-i18next'
import { LoadError, SkeletonList } from '@atrium/ui'
import { BOARD_SKELETON_COLUMNS } from '../../constants'
import { useBoard } from '../../hooks'
import type { BoardProps } from '../../types'
import { BoardColumn } from '../board-column'
import { BoardColumnSkeleton } from '../board-column-skeleton'
import styles from './board.module.css'

export function Board({ projectKey }: BoardProps) {
  const { t } = useTranslation()

  const { columns, isPending, isFailed, refetch } = useBoard(projectKey)

  if (isPending) {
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

  if (isFailed) {
    return (
      <LoadError
        message={t('tasks.loadError')}
        retryLabel={t('common.retry')}
        onRetry={refetch}
      />
    )
  }

  return (
    <div
      role="region"
      aria-label={t('board.label')}
      tabIndex={0}
      className={styles.board}
    >
      {columns.map((column) => (
        <BoardColumn
          key={column.status.id}
          column={column}
          projectKey={projectKey}
        />
      ))}
    </div>
  )
}
