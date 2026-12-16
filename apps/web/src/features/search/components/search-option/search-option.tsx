import type { SearchOptionProps } from '../../types'
import { SearchItemRow } from '../search-item-row'
import styles from './search-option.module.css'

export function SearchOption(props: SearchOptionProps) {
  const { item, isActive, searchTerm, onActivate, onSelect } = props

  return (
    <div
      id={item.id}
      role="option"
      aria-selected={isActive}
      data-active={isActive}
      className={styles.option}
      onMouseDown={(event) => event.preventDefault()}
      onMouseMove={() => onActivate(item.id)}
      onClick={() => onSelect(item)}
    >
      <SearchItemRow item={item} searchTerm={searchTerm} />
    </div>
  )
}
