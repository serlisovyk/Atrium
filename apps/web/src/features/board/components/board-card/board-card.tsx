import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { BoardCardProps } from '../../types'
import { BoardCardContent } from '../board-card-content'
import styles from './board-card.module.css'

export function BoardCard(props: BoardCardProps) {
  const { card, projectKey, projectName, isDraggable } = props

  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    isSorting,
    isDragging,
  } = useSortable({
    id: card.task.id,
    transition: null,
    disabled: { draggable: !isDraggable },
  })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform) }}
      className={styles.item}
      data-sorting={isSorting}
      data-dragging={isDragging}
      data-draggable={isDraggable}
      {...listeners}
    >
      <BoardCardContent
        card={card}
        projectKey={projectKey}
        projectName={projectName}
        isPrefetchPaused={isSorting}
        linkRef={isDraggable ? setActivatorNodeRef : undefined}
        aria-describedby={isDraggable ? attributes['aria-describedby'] : undefined}
      />
    </li>
  )
}
