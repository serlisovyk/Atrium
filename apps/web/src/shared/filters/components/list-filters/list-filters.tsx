import { useTranslation } from 'react-i18next'
import { TextField } from '@atrium/ui'
import type { ListFiltersProps } from '../../types'
import { FilterChips } from '../filter-chips'
import { FiltersPanel } from '../filters-panel'
import styles from './list-filters.module.css'

export function ListFilters(props: ListFiltersProps) {
  const { text, chips, children, onTextChange, onReset } = props

  const { t } = useTranslation()

  return (
    <div className={styles.filters}>
      <div className={styles.toolbar}>
        <TextField
          type="search"
          className={styles.search}
          label={t('common.filters.search')}
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
        />
        <FiltersPanel activeCount={chips.length}>{children}</FiltersPanel>
      </div>
      <FilterChips chips={chips} onReset={onReset} />
    </div>
  )
}
