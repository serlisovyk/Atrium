import type { MentionSuggestionsProps } from '../../types'
import { MENTION_END_OFFSET } from '../../constants'
import styles from './mention-suggestions.module.css'

export function MentionSuggestions(props: MentionSuggestionsProps) {
  const { listId, candidates, activeIndex, label, listRef } = props
  const { optionId, onChoose, onHover, onReachEnd } = props

  return (
    <ul
      ref={listRef}
      id={listId}
      role="listbox"
      popover="manual"
      aria-label={label}
      className={styles.list}
      onScroll={({ currentTarget }) => {
        const { scrollHeight, scrollTop, clientHeight } = currentTarget

        if (scrollHeight - scrollTop - clientHeight <= MENTION_END_OFFSET) {
          onReachEnd()
        }
      }}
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
