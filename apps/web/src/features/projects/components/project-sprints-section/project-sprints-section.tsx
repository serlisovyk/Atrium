import { useTranslation } from 'react-i18next'
import { Card } from '@atrium/ui'
import { ProjectSprintsToggle } from '../project-sprints-toggle'

export function ProjectSprintsSection() {
  const { t } = useTranslation()

  return (
    <Card title={t('projects.sprintsSection.title')}>
      <ProjectSprintsToggle />
    </Card>
  )
}
