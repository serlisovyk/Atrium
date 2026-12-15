import { DndContext, DragOverlay } from '@dnd-kit/core'
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable'
import { useTranslation } from 'react-i18next'
import { LoadError } from '@atrium/ui'
import { HelpTopicLink } from '@shared/components/help-topic-link'
import { HELP_SECTION_ID } from '@shared/constants'
import { useBoard, useBoardDrag, useDropAnimation } from '../../hooks'
import type { BoardProps } from '../../types'
import { BoardCardOverlay } from '../board-card-overlay'
import { BoardColumn } from '../board-column'
import { BoardSkeleton } from '../board-skeleton'
import { BoardStrip } from '../board-strip'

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

  if (isPending) return <BoardSkeleton />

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
      {tasks.length === 0 && (
        <HelpTopicLink section={HELP_SECTION_ID.BOARD}>
          {t('help.topics.board')}
        </HelpTopicLink>
      )}
      <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
        <BoardStrip label={t('board.label')}>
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
        </BoardStrip>
      </SortableContext>
      <DragOverlay dropAnimation={dropAnimation}>
        {activeCard && (
          <BoardCardOverlay card={activeCard} projectKey={projectKey} />
        )}
      </DragOverlay>
    </DndContext>
  )
}
