import type { MentionSuggestionsProps } from '../../types'
import styles from './mention-suggestions.module.css'

export function MentionSuggestions(props: MentionSuggestionsProps) {
  const { listId, candidates, activeIndex, label, listRef } = props
  const { optionId, onChoose, onHover } = props

  return (
    <ul
      ref={listRef}
      id={listId}
      role="listbox"
      popover="manual"
      aria-label={label}
      className={styles.list}
    >
      {candidates.map((candidate, index) => (
        <li
          key={candidate.userId}
          id={optionId(index)}
          role="option"
          aria-selected={index === activeIndex}
          data-active={index === activeIndex}
          className={styles.option}
          onMouseDown={(event) => event.preventDefault()}
          onMouseMove={() => onHover(index)}
          onClick={() => onChoose(candidate)}
        >
          <span className={styles.name}>{candidate.name}</span>
          <span className={styles.email}>{candidate.email}</span>
        </li>
      ))}
    </ul>
  )
}
