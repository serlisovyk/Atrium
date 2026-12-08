import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { UpdateProjectForm } from '../update-project-form'
import styles from './project-details-section.module.css'

export function ProjectDetailsSection() {
  const { t } = useTranslation()

  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('projects.update.title')}
      </h2>
      <UpdateProjectForm />
    </section>
  )
}
