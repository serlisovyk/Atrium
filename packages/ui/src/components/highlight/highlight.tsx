import type { HighlightProps } from '@ui/types'
import styles from './highlight.module.css'
import { splitByQuery } from './utils'

export function Highlight({ text, query = '' }: HighlightProps) {
  const segments = splitByQuery(text, query)

  const nodes = segments.map(({ text: part, isMatch }, index) => {
    if (!isMatch) return part

    return (
      <mark key={index} className={styles.mark}>
        {part}
      </mark>
    )
  })

  return nodes
}
