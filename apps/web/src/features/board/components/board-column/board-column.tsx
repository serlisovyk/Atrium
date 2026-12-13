import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { BoardColumnProps } from '../../types'
import { BoardAddButton } from '../board-add-button'
import { BoardCard } from '../board-card'
import { BoardColumnFrame } from '../board-column-frame'
import styles from './board-column.module.css'

export function BoardColumn(props: BoardColumnProps) {
  const { column, projectKey, canCreate, canReorder, canMoveCard } = props
  const { status, cards } = column

  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    isSorting,
    isDragging,
  } = useSortable({
    id: status.id,
    transition: null,
    disabled: { draggable: !canReorder },
  })

  const cardIds = cards.map(({ task }) => task.id)

  const shift = transform && { ...transform, y: 0, scaleX: 1, scaleY: 1 }

  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      className={styles.handle}
      aria-describedby={attributes['aria-describedby']}
    >
      {status.name}
    </button>
  )

  return (
    <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
      <BoardColumnFrame
        ref={setNodeRef}
        style={{ transform: CSS.Transform.toString(shift) }}
        data-sorting={isSorting}
        data-dragging={isDragging}
        status={status}
        count={cards.length}
        titleContent={canReorder ? handle : undefined}
        headingProps={listeners}
        isDraggable={canReorder}
        actions={
          canCreate && <BoardAddButton status={status} projectKey={projectKey} />
        }
      >
        {cards.map((card) => (
          <BoardCard
            key={card.task.id}
            card={card}
            projectKey={projectKey}
            isDraggable={canMoveCard(card.task)}
          />
        ))}
      </BoardColumnFrame>
    </SortableContext>
  )
}
