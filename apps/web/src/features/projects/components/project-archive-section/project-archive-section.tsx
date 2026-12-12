import { useTranslation } from 'react-i18next'
import { Card } from '@atrium/ui'
import { DeleteProjectControl } from '../delete-project-control'
import { ProjectArchiveToggle } from '../project-archive-toggle'
import styles from './project-archive-section.module.css'

export function ProjectArchiveSection() {
  const { t } = useTranslation()

  return (
    <div className={styles.danger}>
      <Card title={t('projects.archiveSection.title')}>
        <ProjectArchiveToggle />
        <DeleteProjectControl />
      </Card>
    </div>
  )
}
