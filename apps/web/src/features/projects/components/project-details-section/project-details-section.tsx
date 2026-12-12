import { useTranslation } from 'react-i18next'
import { Card } from '@atrium/ui'
import { UpdateProjectForm } from '../update-project-form'

export function ProjectDetailsSection() {
  const { t } = useTranslation()

  return (
    <Card title={t('projects.update.title')}>
      <UpdateProjectForm />
    </Card>
  )
}
