import { SaveButton } from '../save-button'
import type { SavedRowProps } from '../../types'
import styles from './saved-row.module.css'

export function SavedRow({ link, context, name, onRemove }: SavedRowProps) {
  return (
    <li className={styles.row}>
      <div className={styles.body}>
        <div className={styles.link}>{link}</div>
        <span className={styles.context}>{context}</span>
      </div>
      <SaveButton isSaved name={name} onToggle={onRemove} />
    </li>
  )
}
