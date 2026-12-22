import { useTranslation } from 'react-i18next'
import { Card } from '@atrium/ui'
import { ProjectIconSection } from '../project-icon-section'
import { UpdateProjectForm } from '../update-project-form'
import styles from './project-details-section.module.css'

export function ProjectDetailsSection() {
  const { t } = useTranslation()

  return (
    <div className={styles.sections}>
      <Card title={t('projects.update.title')}>
        <UpdateProjectForm />
      </Card>
      <ProjectIconSection />
    </div>
  )
}
