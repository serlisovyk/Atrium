import { useTranslation } from 'react-i18next'
import { LabelChip, Tooltip, VisuallyHidden } from '@atrium/ui'
import { BOARD_CARD_VISIBLE_LABELS } from '../../constants'
import type { BoardCardLabelsProps } from '../../types'
import styles from './board-card-labels.module.css'

export function BoardCardLabels({ labels }: BoardCardLabelsProps) {
  const { t } = useTranslation()

  const visibleLabels = labels.slice(0, BOARD_CARD_VISIBLE_LABELS)
  const hiddenLabels = labels.slice(BOARD_CARD_VISIBLE_LABELS)

  const allNames = labels.map(({ name }) => name).join(', ')
  const hiddenNames = hiddenLabels.map(({ name }) => name).join(', ')
  const hiddenCount = hiddenLabels.length

  const list = (
    <ul aria-label={t('board.card.labels')} className={styles.labels}>
      {visibleLabels.map(({ id, name, color }) => (
        <li key={id} className={styles.label}>
          <LabelChip name={name} color={color} />
        </li>
      ))}
      {hiddenCount > 0 && (
        <li className={styles.more}>
          <span aria-hidden="true">
            {t('board.card.moreLabels', { count: hiddenCount })}
          </span>
          <VisuallyHidden>{hiddenNames}</VisuallyHidden>
        </li>
      )}
    </ul>
  )

  return (
    <div className={styles.line}>
      {hiddenCount > 0 ? <Tooltip label={allNames}>{list}</Tooltip> : list}
    </div>
  )
}
