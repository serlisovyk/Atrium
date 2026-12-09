import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { StatusSwatch } from '@features/statuses'
import type { BoardColumnProps } from '../../types'
import { BoardAddButton } from '../board-add-button'
import { BoardCard } from '../board-card'
import styles from './board-column.module.css'

export function BoardColumn(props: BoardColumnProps) {
  const { column, projectKey, canCreate, canMoveCard } = props
  const { status, cards } = column

  const { t } = useTranslation()

  const headingId = useId()

  const { setNodeRef } = useDroppable({ id: status.id })

  const cardIds = cards.map(({ task }) => task.id)

  return (
    <section ref={setNodeRef} aria-labelledby={headingId} className={styles.column}>
      <div className={styles.header}>
        <StatusSwatch color={status.color} />
        <h2 id={headingId} className={styles.title}>
          {status.name}
        </h2>
        <Badge>{cards.length}</Badge>
        {canCreate && <BoardAddButton status={status} />}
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
