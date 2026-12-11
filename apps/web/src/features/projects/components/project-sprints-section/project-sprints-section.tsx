import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { ProjectSprintsToggle } from '../project-sprints-toggle'
import styles from './project-sprints-section.module.css'

export function ProjectSprintsSection() {
  const { t } = useTranslation()

  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('projects.sprintsSection.title')}
      </h2>
      <ProjectSprintsToggle />
    </section>
  )
}
