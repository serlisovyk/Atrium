import { SortableContext, useSortable } from '@dnd-kit/sortable'
import { useTranslation } from 'react-i18next'
import { BoardCard, BoardColumnFrame } from '@features/board'
import { NO_SORTING_STRATEGY } from '../../constants'
import type { MyTasksBoardColumnProps } from '../../types'

export function MyTasksBoardColumn(props: MyTasksBoardColumnProps) {
  const { column, isBlocked, canMoveTask } = props
  const { status, cards } = column

  const { t } = useTranslation()

  const { setNodeRef } = useSortable({
    id: status.id,
    transition: null,
    disabled: { draggable: true },
  })

  const cardIds = cards.map(({ task }) => task.id)

  const notice = isBlocked ? t('myTasks.board.noStatus') : undefined

  return (
    <SortableContext items={cardIds} strategy={NO_SORTING_STRATEGY}>
      <BoardColumnFrame
        ref={setNodeRef}
        status={status}
        count={cards.length}
        notice={notice}
      >
        {cards.map((card) => (
          <BoardCard
            key={card.task.id}
            card={card}
            projectKey={card.project.key}
            projectName={card.project.name}
            isDraggable={canMoveTask(card.task)}
          />
        ))}
      </BoardColumnFrame>
    </SortableContext>
  )
}
