import { Highlight } from '@atrium/ui'
import type { HelpMatchesProps } from '../../types'
import styles from './help-matches.module.css'

export function HelpMatches({ headings, query }: HelpMatchesProps) {
  if (headings.length === 0) return null

  return (
    <ul className={styles.list}>
      {headings.map((heading) => (
        <li key={heading} className={styles.item}>
          <Highlight text={heading} query={query} />
        </li>
      ))}
    </ul>
  )
}
