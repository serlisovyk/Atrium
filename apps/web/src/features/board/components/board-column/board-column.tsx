import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { StatusSwatch } from '@features/statuses'
import type { BoardColumnProps } from '../../types'
import { BoardAddButton } from '../board-add-button'
import { BoardCard } from '../board-card'
import styles from './board-column.module.css'

export function BoardColumn(props: BoardColumnProps) {
  const { column, projectKey, canCreate, canReorder, canMoveCard } = props
  const { status, cards } = column

  const { t } = useTranslation()

  const headingId = useId()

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

  return (
    <section
      ref={setNodeRef}
      aria-labelledby={headingId}
      style={{ transform: CSS.Transform.toString(shift) }}
      className={styles.column}
      data-sorting={isSorting}
      data-dragging={isDragging}
    >
      <div className={styles.header}>
        <div className={styles.heading} data-draggable={canReorder} {...listeners}>
          <StatusSwatch color={status.color} />
          <h2 id={headingId} className={styles.title}>
            {canReorder && (
              <button
                type="button"
                ref={setActivatorNodeRef}
                className={styles.handle}
                aria-describedby={attributes['aria-describedby']}
              >
                {status.name}
              </button>
            )}
            {!canReorder && status.name}
          </h2>
          <Badge>{cards.length}</Badge>
        </div>
        {canCreate && <BoardAddButton status={status} projectKey={projectKey} />}
      </div>
      {cards.length === 0 && <p className={styles.empty}>{t('board.empty')}</p>}
      {cards.length > 0 && (
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          <ul className={styles.list}>
            {cards.map((card) => (
              <BoardCard
                key={card.task.id}
                card={card}
                projectKey={projectKey}
                isDraggable={canMoveCard(card.task)}
              />
            ))}
          </ul>
        </SortableContext>
      )}
    </section>
  )
}
