import { DndContext, DragOverlay } from '@dnd-kit/core'
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable'
import { useTranslation } from 'react-i18next'
import { LoadError, SkeletonList } from '@atrium/ui'
import { BOARD_SKELETON_COLUMNS } from '../../constants'
import { useBoard, useBoardDrag, useDropAnimation } from '../../hooks'
import type { BoardProps } from '../../types'
import { BoardCardOverlay } from '../board-card-overlay'
import { BoardColumn } from '../board-column'
import { BoardColumnSkeleton } from '../board-column-skeleton'
import styles from './board.module.css'

export function Board({ projectKey, isArchived, hasSprints }: BoardProps) {
  const { t } = useTranslation()

  const dropAnimation = useDropAnimation()

  const {
    statuses,
    tasks,
    members,
    labels,
    now,
    canCreate,
    canReorder,
    canMoveCard,
    isPending,
    isFailed,
    refetch,
  } = useBoard(projectKey, isArchived, hasSprints)

  const {
    columns,
    activeCard,
    sensors,
    collisionDetection,
    announcements,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDragCancel,
  } = useBoardDrag({ projectKey, statuses, tasks, members, labels, now })

  const columnIds = columns.map(({ status }) => status.id)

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
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      accessibility={{
        announcements,
        screenReaderInstructions: { draggable: t('board.drag.instructions') },
      }}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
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
              canCreate={canCreate}
              canReorder={canReorder}
              canMoveCard={canMoveCard}
            />
          ))}
        </div>
      </SortableContext>
      <DragOverlay dropAnimation={dropAnimation}>
        {activeCard && (
          <BoardCardOverlay card={activeCard} projectKey={projectKey} />
        )}
      </DragOverlay>
    </DndContext>
  )
}
