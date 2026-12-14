import type { ShowcaseSectionFrameProps } from '../../types'
import styles from './showcase-section.module.css'

export function ShowcaseSection({ id, title, children }: ShowcaseSectionFrameProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={styles.section}>
      <h2 id={`${id}-title`} className={styles.title}>
        {title}
      </h2>
      <div className={styles.examples}>{children}</div>
    </section>
  )
}
