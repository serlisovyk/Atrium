import { ArrowDown, ArrowUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ActionButton } from '@shared/components/action-button'
import { STATUS_CATEGORY_LABELS } from '../../constants'
import type { StatusRowProps } from '../../types'
import { DeleteStatusControl } from '../delete-status-control'
import { EditStatusControl } from '../edit-status-control'
import { StatusSwatch } from '../status-swatch'
import styles from './status-row.module.css'

export function StatusRow(props: StatusRowProps) {
  const { status, isReadOnly, isFirst, isLast, onMoveUp, onMoveDown } = props

  const { t } = useTranslation()

  const { name, color, category } = status

  return (
    <li className={styles.row}>
      <StatusSwatch color={color} />
      <div className={styles.identity}>
        <p className={styles.name}>{name}</p>
        <p className={styles.category}>{t(STATUS_CATEGORY_LABELS[category])}</p>
      </div>
      {!isReadOnly && (
        <div className={styles.actions}>
          <ActionButton
            icon={ArrowUp}
            label={t('statuses.actions.moveUp', { name })}
            isDisabled={isFirst}
            onClick={onMoveUp}
          />
          <ActionButton
            icon={ArrowDown}
            label={t('statuses.actions.moveDown', { name })}
            isDisabled={isLast}
            onClick={onMoveDown}
          />
          <EditStatusControl status={status} />
          <DeleteStatusControl status={status} />
        </div>
      )}
    </li>
  )
}
