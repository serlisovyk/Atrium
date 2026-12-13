import { DndContext, DragOverlay } from '@dnd-kit/core'
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable'
import { useTranslation } from 'react-i18next'
import { BoardCardOverlay, BoardStrip, useDropAnimation } from '@features/board'
import { useMyTasksBoardDrag } from '../../hooks'
import type { MyTasksBoardProps } from '../../types'
import { MyTasksBoardColumn } from '../my-tasks-board-column'

export function MyTasksBoard({ myTasks, now }: MyTasksBoardProps) {
  const { t } = useTranslation()

  const dropAnimation = useDropAnimation()

  const {
    columns,
    activeCard,
    blockedColumnIds,
    sensors,
    collisionDetection,
    announcements,
    canMoveTask,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
  } = useMyTasksBoardDrag({ myTasks, now })

  const columnIds = columns.map(({ status }) => status.id)

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      accessibility={{
        announcements,
        screenReaderInstructions: { draggable: t('board.drag.instructions') },
      }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
        <BoardStrip label={t('board.label')}>
          {columns.map((column) => (
            <MyTasksBoardColumn
              key={column.status.id}
              column={column}
              isBlocked={blockedColumnIds.includes(column.status.id)}
              canMoveTask={canMoveTask}
            />
          ))}
        </BoardStrip>
      </SortableContext>
      <DragOverlay dropAnimation={dropAnimation}>
        {activeCard && (
          <BoardCardOverlay
            card={activeCard}
            projectKey={activeCard.project.key}
            projectName={activeCard.project.name}
          />
        )}
      </DragOverlay>
    </DndContext>
  )
}
