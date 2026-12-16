import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { SearchResultGroupProps } from '../../types'
import { SearchOption } from '../search-option'
import styles from './search-result-group.module.css'

export function SearchResultGroup(props: SearchResultGroupProps) {
  const { group, activeId, searchTerm, onActivate, onSelect } = props

  const { t } = useTranslation()

  const headingId = useId()

  return (
    <div role="group" aria-labelledby={headingId} className={styles.group}>
      <p id={headingId} className={styles.heading}>
        {t(group.labelKey)}
      </p>
      {group.items.map((item) => (
        <SearchOption
          key={item.id}
          item={item}
          isActive={item.id === activeId}
          searchTerm={searchTerm}
          onActivate={onActivate}
          onSelect={onSelect}
        />
      ))}
    </div>
  )
}
