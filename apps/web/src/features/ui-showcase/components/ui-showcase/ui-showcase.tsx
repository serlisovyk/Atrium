import { useState } from 'react'
import { SHOWCASE_SECTIONS } from '../../constants'
import type { ShowcaseWidth } from '../../types'
import { ShowcaseNav } from '../showcase-nav'
import { ShowcaseSection } from '../showcase-section'
import { ShowcaseToolbar } from '../showcase-toolbar'
import styles from './ui-showcase.module.css'

export function UiShowcase() {
  const [width, setWidth] = useState<ShowcaseWidth>('full')

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>UI showcase</h1>
        <ShowcaseToolbar width={width} onWidthChange={setWidth} />
      </header>
      <main className={styles.main}>
        <ShowcaseNav sections={SHOWCASE_SECTIONS} />
        <div
          role="region"
          aria-label="Components"
          data-width={width}
          className={styles.sections}
        >
          {SHOWCASE_SECTIONS.map(({ id, components, Section }) => (
            <ShowcaseSection key={id} id={id} title={components.join(', ')}>
              <Section />
            </ShowcaseSection>
          ))}
        </div>
      </main>
    </div>
  )
}
