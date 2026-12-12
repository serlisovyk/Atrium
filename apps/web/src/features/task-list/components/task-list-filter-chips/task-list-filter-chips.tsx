import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { TaskListFilterChipsProps } from '../../types'
import styles from './task-list-filter-chips.module.css'

export function TaskListFilterChips({
  chips,
  onRemove,
  onReset,
}: TaskListFilterChipsProps) {
  const { t } = useTranslation()

  if (chips.length === 0) return

  return (
    <div className={styles.row}>
      <ul aria-label={t('taskList.filters.active')} className={styles.chips}>
        {chips.map(({ field, label, text }) => (
          <li key={field} className={styles.chip}>
            <span className={styles.text}>
              {t('taskList.filters.chip', { label, text })}
            </span>
            <button
              type="button"
              className={styles.remove}
              aria-label={t('taskList.filters.removeFilter', { label })}
              onClick={() => onRemove(field)}
            >
              <X
                className={styles.removeIcon}
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
            </button>
          </li>
        ))}
      </ul>
      <Button type="button" variant="ghost" onClick={onReset}>
        {t('taskList.filters.reset')}
      </Button>
    </div>
  )
}
