import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { FilterChipsProps } from '../../types'
import styles from './filter-chips.module.css'

export function FilterChips({ chips, onReset }: FilterChipsProps) {
  const { t } = useTranslation()

  if (chips.length === 0) return

  return (
    <div className={styles.row}>
      <ul aria-label={t('common.filters.active')} className={styles.chips}>
        {chips.map(({ id, label, text, onRemove }) => (
          <li key={id} className={styles.chip}>
            <span className={styles.text}>
              {t('common.filters.chip', { label, text })}
            </span>
            <button
              type="button"
              className={styles.remove}
              aria-label={t('common.filters.removeFilter', { label })}
              onClick={onRemove}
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
        {t('common.filters.reset')}
      </Button>
    </div>
  )
}
