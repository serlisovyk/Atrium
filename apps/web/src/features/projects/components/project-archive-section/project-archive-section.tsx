import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { DeleteProjectControl } from '../delete-project-control'
import { ProjectArchiveToggle } from '../project-archive-toggle'
import styles from './project-archive-section.module.css'

export function ProjectArchiveSection() {
  const { t } = useTranslation()

  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('projects.archiveSection.title')}
      </h2>
      <ProjectArchiveToggle />
      <DeleteProjectControl />
    </section>
  )
}
