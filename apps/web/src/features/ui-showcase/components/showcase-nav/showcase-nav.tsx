import type { ShowcaseNavProps } from '../../types'
import styles from './showcase-nav.module.css'

export function ShowcaseNav({ sections }: ShowcaseNavProps) {
  return (
    <nav aria-label="Sections" className={styles.nav}>
      <ul className={styles.list}>
        {sections.map(({ id, components }) => (
          <li key={id}>
            <a href={`#${id}`}>{components.join(', ')}</a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
