import { useTranslation } from 'react-i18next'
import { STATUS_CATEGORY_LABELS } from '../../constants'
import type { StatusRowProps } from '../../types'
import { EditStatusControl } from '../edit-status-control'
import { StatusSwatch } from '../status-swatch'
import styles from './status-row.module.css'

export function StatusRow({ status, isReadOnly }: StatusRowProps) {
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
          <EditStatusControl status={status} />
        </div>
      )}
    </li>
  )
}
